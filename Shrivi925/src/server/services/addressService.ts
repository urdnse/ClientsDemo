/**
 * SHRIVI Business Services - Customer Delivery Addresses
 *
 * Enforces strict authenticated customer ownership on every read/write operation.
 */

import { AddressType, Customer } from "@prisma/client";
import { validateShippingAddress } from "@/lib/shipping-address";
import { prisma } from "../db/prisma";
import { AuthenticatedUser } from "../middleware/auth";

export interface StorefrontAddressDto {
  id: string;
  type: "home" | "work";
  label: string;
  recipient: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  phone: string;
  isDefault: boolean;
  createdAt: string;
}

export interface AddressMutationInput {
  type?: string;
  label?: string;
  street?: string;
  city?: string;
  state?: string;
  pincode?: string;
  country?: string;
  isDefault?: boolean;
}

function normalizeAddressType(typeOrLabel?: string): AddressType {
  return typeOrLabel?.trim().toLowerCase() === "work" ? "WORK" : "HOME";
}

function mapAddressDto(
  row: {
    id: string;
    type: AddressType;
    isDefault: boolean;
    street: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
    createdAt: Date;
  },
  customer: Pick<Customer, "name" | "phone">
): StorefrontAddressDto {
  const typeLower = row.type.toLowerCase() as "home" | "work";
  return {
    id: row.id,
    type: typeLower,
    label: typeLower === "work" ? "Work" : "Home",
    recipient: customer.name,
    street: row.street,
    city: row.city,
    state: row.state,
    pincode: row.pincode,
    country: row.country,
    phone: customer.phone,
    isDefault: row.isDefault,
    createdAt: row.createdAt.toISOString(),
  };
}

function validateAddressFields(
  input: AddressMutationInput,
  partial = false
): { error?: string } {
  const result = validateShippingAddress(input, {
    partial,
    requireCountry: !partial && input.country !== undefined,
  });
  return result.valid ? {} : { error: result.error };
}

async function resolveOrCreateCustomer(authUser: AuthenticatedUser): Promise<Customer> {
  if (authUser.customerId) {
    const byId = await prisma.customer.findUnique({ where: { id: authUser.customerId } });
    if (byId) return byId;
  }

  const email = authUser.email.toLowerCase().trim();
  const existing = await prisma.customer.findUnique({ where: { email } });
  if (existing) return existing;

  const user = await prisma.user.findUnique({ where: { id: authUser.userId } });
  const created = await prisma.customer.create({
    data: {
      email,
      name: user?.name || authUser.name || "SHRIVI Customer",
      phone: user?.phone || "",
      googleSub: user?.googleSub || null,
      emailVerifiedAt: user?.emailVerifiedAt || null,
      avatar: user?.avatar || null,
    },
  });

  await prisma.user
    .update({
      where: { id: authUser.userId },
      data: { customerId: created.id },
    })
    .catch(() => {});

  return created;
}

export class AddressService {
  public static async listForUser(
    authUser: AuthenticatedUser
  ): Promise<StorefrontAddressDto[]> {
    const customer = await resolveOrCreateCustomer(authUser);
    const rows = await prisma.address.findMany({
      where: { customerId: customer.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });

    return rows.map((row) => mapAddressDto(row, customer));
  }

  public static async createForUser(
    authUser: AuthenticatedUser,
    input: AddressMutationInput
  ): Promise<{ address?: StorefrontAddressDto; error?: string; status?: number }> {
    const validation = validateAddressFields(input, false);
    if (validation.error) {
      return { error: validation.error, status: 400 };
    }

    const customer = await resolveOrCreateCustomer(authUser);
    const type = normalizeAddressType(input.type || input.label);

    const created = await prisma.$transaction(
      async (tx) => {
        const existingCount = await tx.address.count({
          where: { customerId: customer.id },
        });

        const makeDefault = Boolean(input.isDefault) || existingCount === 0;
        if (makeDefault && existingCount > 0) {
          await tx.address.updateMany({
            where: { customerId: customer.id, isDefault: true },
            data: { isDefault: false },
          });
        }

        return tx.address.create({
          data: {
            customerId: customer.id,
            type,
            isDefault: makeDefault,
            street: input.street!.trim(),
            city: input.city!.trim(),
            state: input.state!.trim(),
            pincode: input.pincode!.trim(),
            country: input.country?.trim() || "India",
          },
        });
      },
      { maxWait: 10000, timeout: 20000 }
    );

    return { address: mapAddressDto(created, customer), status: 201 };
  }

  public static async updateForUser(
    authUser: AuthenticatedUser,
    addressId: string,
    input: AddressMutationInput
  ): Promise<{ address?: StorefrontAddressDto; error?: string; status?: number }> {
    const validation = validateAddressFields(input, true);
    if (validation.error) {
      return { error: validation.error, status: 400 };
    }

    const existing = await prisma.address.findUnique({
      where: { id: addressId },
      include: { customer: true },
    });

    if (!existing) {
      return { error: "Address not found.", status: 404 };
    }

    if (existing.customer.email.toLowerCase() !== authUser.email.toLowerCase()) {
      return { error: "Forbidden: You do not have permission to modify this address.", status: 403 };
    }

    const updated = await prisma.$transaction(
      async (tx) => {
        if (input.isDefault === true) {
          await tx.address.updateMany({
            where: { customerId: existing.customerId, NOT: { id: addressId } },
            data: { isDefault: false },
          });
        }

        return tx.address.update({
          where: { id: addressId },
          data: {
            ...(input.type !== undefined || input.label !== undefined
              ? { type: normalizeAddressType(input.type || input.label) }
              : {}),
            ...(input.street !== undefined ? { street: input.street.trim() } : {}),
            ...(input.city !== undefined ? { city: input.city.trim() } : {}),
            ...(input.state !== undefined ? { state: input.state.trim() } : {}),
            ...(input.pincode !== undefined ? { pincode: input.pincode.trim() } : {}),
            ...(input.country !== undefined ? { country: input.country.trim() } : {}),
            ...(input.isDefault !== undefined ? { isDefault: input.isDefault } : {}),
          },
        });
      },
      { maxWait: 10000, timeout: 20000 }
    );

    return { address: mapAddressDto(updated, existing.customer), status: 200 };
  }

  public static async deleteForUser(
    authUser: AuthenticatedUser,
    addressId: string
  ): Promise<{ deleted?: boolean; error?: string; status?: number }> {
    const existing = await prisma.address.findUnique({
      where: { id: addressId },
      include: { customer: true },
    });

    if (!existing) {
      return { error: "Address not found.", status: 404 };
    }

    if (existing.customer.email.toLowerCase() !== authUser.email.toLowerCase()) {
      return { error: "Forbidden: You do not have permission to delete this address.", status: 403 };
    }

    await prisma.$transaction(
      async (tx) => {
        await tx.address.delete({ where: { id: addressId } });

        if (existing.isDefault) {
          const nextDefault = await tx.address.findFirst({
            where: { customerId: existing.customerId },
            orderBy: { createdAt: "desc" },
          });
          if (nextDefault) {
            await tx.address.update({
              where: { id: nextDefault.id },
              data: { isDefault: true },
            });
          }
        }
      },
      { maxWait: 10000, timeout: 20000 }
    );

    return { deleted: true, status: 200 };
  }
}
