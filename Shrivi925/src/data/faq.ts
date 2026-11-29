export interface FaqItem {
  question: string;
  answer: string;
}

export interface FaqGroup {
  title: string;
  items: FaqItem[];
}

export const FAQ_GROUPS: FaqGroup[] = [
  {
    title: "Products & Authenticity",
    items: [
      {
        question: "Is all SHRIVI jewellery made of genuine 925 sterling silver?",
        answer:
          "Yes. Every SHRIVI piece is crafted in genuine 925 sterling silver and accompanied by a hallmark authenticity certificate.",
      },
      {
        question: "Does every order include a Hallmark Certificate?",
        answer:
          "Yes, a Hallmark Certificate is included inside your signature SHRIVI gift box with every order.",
      },
      {
        question: "How should I care for my 925 sterling silver jewellery?",
        answer:
          "Store your pieces in the soft pouch or burgundy box provided, away from moisture and perfumes, and gently wipe with a soft dry cloth after wear.",
      },
    ],
  },
  {
    title: "Orders & Payments",
    items: [
      {
        question: "What payment options will be supported?",
        answer:
          "SHRIVI supports Razorpay (UPI, Cards, Netbanking) as well as Cash on Delivery (COD) for eligible pin codes. Note: Live payment processing is disabled in this design preview.",
      },
      {
        question: "Can I preview Cash on Delivery during checkout?",
        answer:
          "Yes, you can select Cash on Delivery or Online Payment in the Checkout Preview to review the complete customer flow.",
      },
    ],
  },
  {
    title: "Shipping & Delivery",
    items: [
      {
        question: "Do you offer worldwide delivery?",
        answer:
          "Yes, SHRIVI offers tracked domestic delivery across India as well as worldwide shipping.",
      },
      {
        question: "How is my jewellery packaged?",
        answer:
          "Every order arrives in SHRIVI's signature burgundy keepsake box with protective cushioning and your Hallmark Certificate.",
      },
    ],
  },
  {
    title: "Returns & Refunds",
    items: [
      {
        question: "What is SHRIVI's return and exchange policy?",
        answer:
          "Unworn pieces in original packaging with the Hallmark Certificate intact are eligible for return or exchange within the policy window detailed on our Returns & Refunds page.",
      },
    ],
  },
  {
    title: "Account & Support",
    items: [
      {
        question: "How can I reach SHRIVI customer care?",
        answer:
          "You can reach us on WhatsApp at +91 9315369925, via Instagram @shrivi.jeweller, or through our Contact Us page.",
      },
    ],
  },
];
