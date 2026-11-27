export type FragranceFamily =
  | "woody"
  | "floral"
  | "oriental"
  | "fresh";

export type CollectionCategory =
  | "private-blend"
  | "extrait"
  | "eau"
  | "oud-series"
  | "combos";

export type Audience = "men" | "women" | "unisex";

export interface ProductSize {
  label: "50ml" | "100ml";
  price: number;
  compareAtPrice?: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  collectionLabel: string;
  category: CollectionCategory;
  family: FragranceFamily;
  familyLabel: string;
  audience: Audience;
  shortNotes: string;
  description: string;
  batchNumber: string;
  concentration: string;
  image: string;
  gallery: string[];
  sizes: ProductSize[];
  notes: {
    top: string;
    heart: string;
    base: string;
  };
  featured?: boolean;
  bestseller?: boolean;
  isNew?: boolean;
}

export const BRAND_ASSETS = {
  logo: "https://lh3.googleusercontent.com/aida-public/AB6AXuA9_zFVUCmRS_cA58qwHY4TKDTRXSaTAIcllOVpumGLTUvH9UOMMvnveJqNc99FL5juLcE6RO6y6NbvTNrI_7NJKIiYTNqHlRmhylUox_uv1yGJwh-MC3bpLMpEn-wHBTwHuxnogWHHDWRSe1SJC4IraiuRE8B1UM74MzCBsGm1avxpUgp0tMyjHKz3zNjhJXxaxHh7muKH2fIGKGgB6jhq5o93Qe8puWaxZXHjO7yj",
  heroDesktop:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuCmM7xtVBPv7lGhpTelO8UGgqeZGGaDOIDA0WRgz0xpzUDmGvnwwqqgsj6HDGXild3JpymqbZojUNL9lgjrS4gGbihpGayg4jqM9temWzbrIJws0zHvW7vGMPA3Cbx3tGxIj86FXrgv_wEbTIOLXpgePQJ8GD0K0y8lgcD_uf3XxQNjdhz4NlDfznmfdSBAUlDxuWTqIdNUZQhFClKqTwSq4e_IrPsxo7pnxUAbdrFZ",
  heroMobile:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuDRyX9SPb4qb3yiGvUyX3B-eTv87-XjGjqeJTxeflUDXyuxSCKhtsB6heNUptJJDfInlzplfuNlUR-MjQ5YV1pw9IPa5tyoAhmkzWHrfD2KnQ9bdUuqFcDWUg0WT9KdfO8YoGcV6CmfLwNMduTeEu_KSYDWL9qiFQ_Kv17nc3L93vFgQbt3CeZ51OvRacVoB1F5X8sl4DmzBsnaqE2zve_AupHc0q1UamQzhPuvTb5M",
  categoryMen:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuCHoLYATbQsgDVKKgC5TGvudnki60Sk45FMjcdOMpmzlg4nssuTKH3vvjzIaQgWMQyBvUDfcCIVnpMeFMjQfb5KyFLv6ZCS_qdLpsW5uOveOJoXGSi_ZvPidUyQvjDEMNiysQ1XGpTSON_8QG6sjvBIQtzLKBw3owwjBKgcQAPXMnQr2XtHfKiBak1PuhBQgZ49TnKm81v2iyi-CqX6ofNOGK67cr7kmhYus0yP3J0N",
  categoryWomen:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuCCYXPfiAq0RsFZv22NAjfumEwgF0Kb7uyQyU4yneCPxhCZhkhog39zg3b0pw9vYk7bjeWFFr90m0Nfo9DN0DjRsSaR-8n_MJnCEfd3XXxZdCAb8eRcWHkS77Xa4mBfzZfTk7vE3AJaOABh38j5DgY0VuV81SnJJ4-ZtJmyj5VHmfna8eNBp973oZv-9lWf7AlME4KDTw5uyuCO9ahX6MUGsLMERBZV9HHNdDmGGYjV",
  categoryUnisex:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuCuEsNlRptP_0n9NRzDB0nyW8eB_p99lVdkDZszGrN-ElkeVw14sjJ1te1_zadR6nOZ_8OhaPRKIoPp-vb9wim5w41iUjYEDCzrV6xPSTDz5683QnP3v91ER07rMwfBOthYLM1w5ko8DsYdzZcqA2K8HNNj2FeaRK0W2QpeO2SKv173tiTYseeGqZenNcOYgrK-XvKUQvoI-oV7yCLQRWZGZ2OfbnUR-BW4eTsl-v6A",
  atelierBanner:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuA1XPL1iVSOrtxrMunm5tVbXukJDzVjMu1RxFTdPD0HjBxvH6FjxlZHYMb_Vf70E1C_oPsl3M3MZDoKOUfk0EuRuebS_TtXYHysZQQlBJzFj80GvrXWnw7rhaBJPvc1jJE_8cWP2HiDrlF3TrJ96MPphk77HLfBpe7c7aHs_kF3xaufQhhD10eEM9TnocNftFc0InHpkZ5LiYJvz3nJoSAaJw8HzRCJ1wigffNPoTLE",
};

export const PRODUCTS: Product[] = [
  {
    id: "santal-noir-absolu",
    slug: "santal-noir-absolu",
    name: "Santal Noir Absolu",
    collectionLabel: "Private Blend",
    category: "private-blend",
    family: "woody",
    familyLabel: "Woody & Earthy",
    audience: "unisex",
    shortNotes: "Cardamom, Mysore Sandalwood, Smoked Leather",
    description:
      "A profound exploration of sacred woods and midnight shadows. Santal Noir Absolu centers on rare, sustainably harvested Mysore sandalwood wrapped in smoky leather accords and creamy iris absolute, creating an unforgettable aura of quiet sophistication.",
    batchNumber: "Handcrafted Batch #402",
    concentration: "Extrait de Parfum",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDH55APPNttJ8KWIGboFQpz7SogNaoI8BXCxVTw68FX78YHm9ua10rTU0zvU2StBAzItDnyhIdJT_3ELnnhjkOcWtUZjomhQ592yEe50857WuP8dO1oWuKWHt-JgYDd8CLc1isz14pvHJ52bAfIUe6HzqO6m9QqriHWRWviSpHojKK94bCRppkVUSPCz5IVynAwnbZM-usR92qkwjdlvdTtG_Y2xQjxOvdCe7WbTV2a",
    gallery: [
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDH55APPNttJ8KWIGboFQpz7SogNaoI8BXCxVTw68FX78YHm9ua10rTU0zvU2StBAzItDnyhIdJT_3ELnnhjkOcWtUZjomhQ592yEe50857WuP8dO1oWuKWHt-JgYDd8CLc1isz14pvHJ52bAfIUe6HzqO6m9QqriHWRWviSpHojKK94bCRppkVUSPCz5IVynAwnbZM-usR92qkwjdlvdTtG_Y2xQjxOvdCe7WbTV2a",
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDH6x710OJGm2B-zJY77S8BVv6D920uwNo8HECO7vh_BUQp7Lr5uXxWs53tAoHeLwZdu19o-2tgsTtqKN2FOj9cyMGCaj5xBe6bVKKmOwskJFUMztMTfNewc9PYEuHvbuCOIXqdS1FZRECw1zzkMPBsYFvXsY-akL80UPCaNxo6lBv94A78jcOMMPzZha15knXbqwDV5EXyXAPpaf214egykTocEMtJHq1I99b44aZO",
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBWOVZaEB-cyzGdv05SHlP6qyYp1l6ZnD3uwz8efkhTNhQX1A0QWB_blnI7cvudY8YuHdBgzvW4Qo1La1sTpOkYiwWzJuYOyQK1Hf89sD3U9wo0KY6DtcMuYPaddR9HgtUI5FmUo5Vafs9hboKBhzwkL5ORUW19FlMHq_ZVVX1rujiNQmxYCfrfbGO0eAsdfnzOfxr-MYI8W04_yuRWtaFdMw06NOcJpSmQgxbIZ-ec",
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAJBiYtNwV8UDZgLSef02mAzJlfkcx-yZeAcAGriBHUeo8eVAoBWlASvKyVxE5jLxKFPl2X57-hUK3dnoWGRKGm1hXLU3gtjhMEzjaHRIfm0tJgfeHrk8xQRbgz8aLKZlaSgumK8wIkrSenbSfc6zt0U0IQ5HpY1FwSlrczOt2mWyyTR4XLW_Gn2KjF1Zv8sPkjobQE0CsBlJx9diaDLJB0ABqqCLYI9Ilu_d2fRcOL",
    ],
    sizes: [
      { label: "50ml", price: 8500, compareAtPrice: 9500 },
      { label: "100ml", price: 12500, compareAtPrice: 14000 },
    ],
    notes: {
      top: "Cardamom, Bergamot",
      heart: "Sandalwood, Iris, Violet",
      base: "Amber, Cedarwood, Leather",
    },
    featured: true,
    bestseller: true,
  },
  {
    id: "oud-imperial-noir",
    slug: "oud-imperial-noir",
    name: "Oud Impérial Extrait",
    collectionLabel: "Oud Series",
    category: "oud-series",
    family: "oriental",
    familyLabel: "Oriental & Amber",
    audience: "men",
    shortNotes: "Assamese Oud, Saffron, Golden Amber",
    description:
      "Rare wild Assamese oud resin intertwined with crimson Kashmiri saffron and warm golden amber. Aged in dark oak casks for an enveloping nocturnal trail.",
    batchNumber: "Handcrafted Batch #318",
    concentration: "Extrait de Parfum",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBvKdcUUvTf0LDZTMrkZuGpI01lYOp2g38oRKTgOcXeX5g0CwplMttTn0rWFnc2-yvV0TeJT8MRj4ljzkPerKUaUqWETlk-7ZZTCd9if-S1TOtLhRusGkE2eTUfiD4oeW6dXKPqF4VK0fDuwmJ7bbfvErBgfEk2RufQ9KyOD9iumgCcu2FnNAGoHLhGMbD4Rs0cxjSDKmPUgd5_3ICyiAWpTfONn3jvxNROby-_bYf5",
    gallery: [
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBvKdcUUvTf0LDZTMrkZuGpI01lYOp2g38oRKTgOcXeX5g0CwplMttTn0rWFnc2-yvV0TeJT8MRj4ljzkPerKUaUqWETlk-7ZZTCd9if-S1TOtLhRusGkE2eTUfiD4oeW6dXKPqF4VK0fDuwmJ7bbfvErBgfEk2RufQ9KyOD9iumgCcu2FnNAGoHLhGMbD4Rs0cxjSDKmPUgd5_3ICyiAWpTfONn3jvxNROby-_bYf5",
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBqrfKA5IKcHBu4pmkz01NpSPylJnRFh_sV5QnRTS0ToOMF4nXm-knSOJsw1SE_8My3GsIr7BoBuCyRBn-gOiR9YOrZzHVVpTjJadf34cneELkldsH92QGEba9arW1akGTdi3HdfPKdGNWQIDFV9-iQsaunAQH9QwRT87RZPRGLySDwefJJ_8fIsAceo-r2U3ApPeWvMvSFaEIF1By_2MJuaDT0NfpOQGTQf8T7dDHC",
    ],
    sizes: [
      { label: "50ml", price: 10900 },
      { label: "100ml", price: 14500, compareAtPrice: 16000 },
    ],
    notes: {
      top: "Kashmiri Saffron, Black Pepper",
      heart: "Assamese Oud, Damask Rose",
      base: "Golden Amber, Labdanum, Incense",
    },
    featured: true,
    bestseller: true,
  },
  {
    id: "velvet-noir",
    slug: "velvet-noir",
    name: "Velvet Noir",
    collectionLabel: "Oud Series",
    category: "oud-series",
    family: "oriental",
    familyLabel: "Oud & Amber",
    audience: "unisex",
    shortNotes: "Saffron, Black Rose, Smoked Oud",
    description:
      "An opulent chiaroscuro of dark Damask rose petals drenched in spiced saffron and smoky oud wood, softened by a velvet ambergris dry-down.",
    batchNumber: "Handcrafted Batch #209",
    concentration: "Extrait de Parfum",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuA4COJWmZ3251HEGppFs37uGVEzByFwJKw05LBQMMJtIRSgN7cFvf3bGBcjs7a031U3LzcsbxqfdC99Dmpbif99wlZLzxHE-AIK1NDHXTxFaKjYaUHCPskvnqfT0Rq9LlvvZ3_UCFLcIEhTMmfMJW2tfLXHzOxbAB92cjpRyzrsYiQPB5bovKT2rkPnOYEJZ0aiyn-5eapSsY8zj7cjPx-l557nfWO4YwruEvtqDZ8Z",
    gallery: [
      "https://lh3.googleusercontent.com/aida-public/AB6AXuA4COJWmZ3251HEGppFs37uGVEzByFwJKw05LBQMMJtIRSgN7cFvf3bGBcjs7a031U3LzcsbxqfdC99Dmpbif99wlZLzxHE-AIK1NDHXTxFaKjYaUHCPskvnqfT0Rq9LlvvZ3_UCFLcIEhTMmfMJW2tfLXHzOxbAB92cjpRyzrsYiQPB5bovKT2rkPnOYEJZ0aiyn-5eapSsY8zj7cjPx-l557nfWO4YwruEvtqDZ8Z",
    ],
    sizes: [
      { label: "50ml", price: 6500 },
      { label: "100ml", price: 8900 },
    ],
    notes: {
      top: "Saffron, Pink Peppercorn",
      heart: "Black Rose, Incense",
      base: "Smoked Oud, Ambergris",
    },
    bestseller: true,
  },
  {
    id: "jasmine-imperial",
    slug: "jasmine-imperial",
    name: "Jasmine Impérial",
    collectionLabel: "Floral Absolutes",
    category: "extrait",
    family: "floral",
    familyLabel: "Floral Absolute",
    audience: "women",
    shortNotes: "Sambac Jasmine, Tuberose, White Musk",
    description:
      "Harvested before sunrise in Madurai, luminous Sambac jasmine meets creamy tuberose and a whisper of clean white musk.",
    batchNumber: "Handcrafted Batch #114",
    concentration: "Extrait de Parfum",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDgkkg-Xj9gR-nd4G0KL5gYGx7d2uOepmIJeWApGNhe8NUKs7l4cfer2amPvN-WHS-HpNyDJcWSQbmHYO71AkIobanxrAFuqVLKpTWPmlNKte1lhmOt0sP4wvNh8G-o7fqh9goa14JoRdGvDu1_F3MSH6w-piXXyCgTg57dATv8SoTwuHEyv3zspqXBi-uTXEwscdCEU5ir4wN6xCij6sB6eSY677PAsa4FnI7S6JPj",
    gallery: [
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDgkkg-Xj9gR-nd4G0KL5gYGx7d2uOepmIJeWApGNhe8NUKs7l4cfer2amPvN-WHS-HpNyDJcWSQbmHYO71AkIobanxrAFuqVLKpTWPmlNKte1lhmOt0sP4wvNh8G-o7fqh9goa14JoRdGvDu1_F3MSH6w-piXXyCgTg57dATv8SoTwuHEyv3zspqXBi-uTXEwscdCEU5ir4wN6xCij6sB6eSY677PAsa4FnI7S6JPj",
    ],
    sizes: [
      { label: "50ml", price: 5400 },
      { label: "100ml", price: 7500 },
    ],
    notes: {
      top: "Mandarin Blossom, Green Pear",
      heart: "Sambac Jasmine, Tuberose",
      base: "White Musk, Cashmere Wood",
    },
    bestseller: true,
  },
  {
    id: "bergamot-solstice",
    slug: "bergamot-solstice",
    name: "Bergamot Solstice",
    collectionLabel: "Private Blend",
    category: "eau",
    family: "fresh",
    familyLabel: "Citrus Woody",
    audience: "unisex",
    shortNotes: "Calabrian Bergamot, Pink Pepper, Vetiver",
    description:
      "Sun-drenched Calabrian bergamot rind crushed with sparkling pink peppercorn and anchored by earthy Haitian vetiver.",
    batchNumber: "Handcrafted Batch #508",
    concentration: "Eau de Parfum",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBK_98XlpAGjmgABM2Q23AOuWeDsvuVQA777tqGJ_Cy2jydkoa-s5O04SBv6Q954rUYTHPI-H9h0kNFCrPIZkzva1ocyL9S7ipTUtoh3Sguw7LatMZIGlUDgcWyw63xBWfBZ-i_FKjKzat3H8YGrPDxxEuUCGDCXe1iDU9cQTHB_-qgE1S1P6Op0sy4grP1Sj32yFP1j27GmrESQodCNLgvrqA1YzH_oFfxKCqri3Cm",
    gallery: [
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBK_98XlpAGjmgABM2Q23AOuWeDsvuVQA777tqGJ_Cy2jydkoa-s5O04SBv6Q954rUYTHPI-H9h0kNFCrPIZkzva1ocyL9S7ipTUtoh3Sguw7LatMZIGlUDgcWyw63xBWfBZ-i_FKjKzat3H8YGrPDxxEuUCGDCXe1iDU9cQTHB_-qgE1S1P6Op0sy4grP1Sj32yFP1j27GmrESQodCNLgvrqA1YzH_oFfxKCqri3Cm",
    ],
    sizes: [
      { label: "50ml", price: 4800 },
      { label: "100ml", price: 6800 },
    ],
    notes: {
      top: "Calabrian Bergamot, Neroli",
      heart: "Pink Pepper, Petitgrain",
      base: "Haitian Vetiver, White Cedar",
    },
    bestseller: true,
    isNew: true,
  },
  {
    id: "rose-imperiale",
    slug: "rose-imperiale",
    name: "Rose Impériale",
    collectionLabel: "Extrait de Parfum",
    category: "extrait",
    family: "floral",
    familyLabel: "Floral Absolutes",
    audience: "women",
    shortNotes: "Centifolia Rose, Violet Leaf, White Musk",
    description:
      "Centifolia roses hand-picked at dawn in Grasse, layered with dewy violet leaf and a crystalline veil of white musk.",
    batchNumber: "Handcrafted Batch #241",
    concentration: "Extrait de Parfum",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuA2bPYiHcxX5naWt1CNNHDAE8LG5n_vpWlH38TfhLEf0O8AZEhJHyK4dpCLKBdZ90CMtef6kOSyx8jH3ZHzkO1tQwEqEGWT8yRdW2Tb-bZ598Om-GlBvGHthkKy5aYUXwk0d2pXBcBRbgNUv3WwCwVOBDu4R86lRURCFhMTAAqXDriEf_bvrAwtMEF-4i8nT_AK4jTNSt2MbhW-NP-GIV7AA8na_12W4SpDGSY8D2kz",
    gallery: [
      "https://lh3.googleusercontent.com/aida-public/AB6AXuA2bPYiHcxX5naWt1CNNHDAE8LG5n_vpWlH38TfhLEf0O8AZEhJHyK4dpCLKBdZ90CMtef6kOSyx8jH3ZHzkO1tQwEqEGWT8yRdW2Tb-bZ598Om-GlBvGHthkKy5aYUXwk0d2pXBcBRbgNUv3WwCwVOBDu4R86lRURCFhMTAAqXDriEf_bvrAwtMEF-4i8nT_AK4jTNSt2MbhW-NP-GIV7AA8na_12W4SpDGSY8D2kz",
    ],
    sizes: [
      { label: "50ml", price: 10200 },
      { label: "100ml", price: 14200 },
    ],
    notes: {
      top: "Black Currant, Dewy Violet Leaf",
      heart: "Centifolia Rose, Peony",
      base: "White Musk, Orris Butter",
    },
    bestseller: true,
  },
  {
    id: "cedrat-eclat",
    slug: "cedrat-eclat",
    name: "Cédrat Éclat",
    collectionLabel: "Eau de Parfum",
    category: "eau",
    family: "fresh",
    familyLabel: "Fresh & Citrus",
    audience: "unisex",
    shortNotes: "Calabrian Bergamot, Iced Verbena, Cedarwood",
    description:
      "Sparkling Calabrian bergamot and crushed lemon verbena over crisp Atlas cedarwood for an effortless daytime signature.",
    batchNumber: "Handcrafted Batch #192",
    concentration: "Eau de Parfum",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAhrQKlHoI2gKp0MegwxaKeJVdkT6SYlSQH4JHGQib1zKhRuk3HTyWO01cmtzJWGq8RTAUUfg7_QRQU32C0m50F9szQeu2N_hmQjDmWIQCqdFdRo8ZXeP1ufq5HSK1B6OV9bceheBO_u610k2UiVbgBXMd35EDjlWbdPyXGsMRX3cgziTXGh9hom1ZkAbmaIW568w_JGv-qRB_O55BWAElwLZU9IOM7zgvWLhUVZVQT",
    gallery: [
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAhrQKlHoI2gKp0MegwxaKeJVdkT6SYlSQH4JHGQib1zKhRuk3HTyWO01cmtzJWGq8RTAUUfg7_QRQU32C0m50F9szQeu2N_hmQjDmWIQCqdFdRo8ZXeP1ufq5HSK1B6OV9bceheBO_u610k2UiVbgBXMd35EDjlWbdPyXGsMRX3cgziTXGh9hom1ZkAbmaIW568w_JGv-qRB_O55BWAElwLZU9IOM7zgvWLhUVZVQT",
    ],
    sizes: [
      { label: "50ml", price: 7800 },
      { label: "100ml", price: 9800 },
    ],
    notes: {
      top: "Citron, Calabrian Bergamot",
      heart: "Iced Verbena, White Tea",
      base: "Atlas Cedarwood, Ambrette",
    },
    isNew: true,
  },
  {
    id: "cafe-nocturne",
    slug: "cafe-nocturne",
    name: "Café Nocturne",
    collectionLabel: "Private Blend",
    category: "private-blend",
    family: "oriental",
    familyLabel: "Oriental & Amber",
    audience: "men",
    shortNotes: "Roasted Coffee, Tonka Bean, Bourbon Vanilla",
    description:
      "Dark roast Ethiopian coffee absolute laced with roasted tonka bean, cacao nibs, and warm Madagascar bourbon vanilla.",
    batchNumber: "Handcrafted Batch #305",
    concentration: "Eau de Parfum",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBpKoHCK_eVA3XEwV7w--xaqz8ijNvrKcasebNUia9lDvJ0ctJjB_rFC3NG4MO2DX_URUZbRcRh71A2k54iaTDhfdxFBSR1e99t7hqmSarLzJtjU411CVuPxXpFhzHzUYjk7rx9NhQOyHPGBjSJjk_TsejoWOqu-M-mlAaMziWdH4nqDWLn7T6GTW-5myPrUHJVkaZaaT12_-oTVOK7nvxigQPwYe74x1Pm_4ZF13FB",
    gallery: [
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBpKoHCK_eVA3XEwV7w--xaqz8ijNvrKcasebNUia9lDvJ0ctJjB_rFC3NG4MO2DX_URUZbRcRh71A2k54iaTDhfdxFBSR1e99t7hqmSarLzJtjU411CVuPxXpFhzHzUYjk7rx9NhQOyHPGBjSJjk_TsejoWOqu-M-mlAaMziWdH4nqDWLn7T6GTW-5myPrUHJVkaZaaT12_-oTVOK7nvxigQPwYe74x1Pm_4ZF13FB",
    ],
    sizes: [
      { label: "50ml", price: 8200 },
      { label: "100ml", price: 11400 },
    ],
    notes: {
      top: "Dark Roast Coffee, Cardamom",
      heart: "Cocoa Nib, Roasted Tonka",
      base: "Bourbon Vanilla, Benzoin",
    },
  },
  {
    id: "figuier-sauvage",
    slug: "figuier-sauvage",
    name: "Figuier Sauvage",
    collectionLabel: "Eau de Parfum",
    category: "eau",
    family: "woody",
    familyLabel: "Woody & Earthy",
    audience: "unisex",
    shortNotes: "Green Fig Leaf, Milky Fig, Cypress Wood",
    description:
      "Crushed green fig leaves and sun-warmed fig sap balanced with Mediterranean cypress wood and dry cedar.",
    batchNumber: "Handcrafted Batch #177",
    concentration: "Eau de Parfum",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuCrtd30jz8YDIcUmBpqg_GB_zXfACmlKbBGBu9LncZxF8zpJpVSJG2Gck4NYAYROYjoRSxt8gvCttTonOzzNGDG4bbegJRQGNzFrgexyIixMSY0Cvf71K5toDwivlAFHQV-FqOrr2mJPapfnfdsJUHVPXb2u5xBF20lD0zSasso41ImNw54ItJyyUNUyKM72sa76NuF49FycyEaNwk0OPGEF5Be01PvSyImeuVU8Ego",
    gallery: [
      "https://lh3.googleusercontent.com/aida-public/AB6AXuCrtd30jz8YDIcUmBpqg_GB_zXfACmlKbBGBu9LncZxF8zpJpVSJG2Gck4NYAYROYjoRSxt8gvCttTonOzzNGDG4bbegJRQGNzFrgexyIixMSY0Cvf71K5toDwivlAFHQV-FqOrr2mJPapfnfdsJUHVPXb2u5xBF20lD0zSasso41ImNw54ItJyyUNUyKM72sa76NuF49FycyEaNwk0OPGEF5Be01PvSyImeuVU8Ego",
    ],
    sizes: [
      { label: "50ml", price: 7400 },
      { label: "100ml", price: 10200 },
    ],
    notes: {
      top: "Green Fig Leaf, Galbanum",
      heart: "Milky Fig Fruit, Coconut Milk",
      base: "Cypress Wood, White Cedar",
    },
  },
  {
    id: "tobacco-monarch",
    slug: "tobacco-monarch",
    name: "Tobacco Monarch",
    collectionLabel: "Private Blend",
    category: "private-blend",
    family: "oriental",
    familyLabel: "Leather & Tobacco",
    audience: "men",
    shortNotes: "Tobacco Leaf, Wild Honey, Aged Cognac",
    description:
      "Warm Cuban tobacco leaves steeped in aged cognac, spiced clove, and dark wildflower honey for commanding evening presence.",
    batchNumber: "Handcrafted Batch #411",
    concentration: "Extrait de Parfum",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuA-y4Q_HRQyUO4O3Q4iDtuiYSEHme1WwV7orop-lQrEDDa0g1ZnqmNQ9y3UTR20ubDmct422MnXM6tM-NmyFHxxUEPxo5FrbW1VHEP49V5xRSZjvEKGDio0lNJ9TV0pasNljRvvyEm6NyJ4LiNCgOa1byoag7hLSti__t2YdQX5UFGodsffxnK_oqhfRMRkKRBiqyVxp3FHVqMacgGjZ5qTPuXj2AXC6wRc19Eqs_vO",
    gallery: [
      "https://lh3.googleusercontent.com/aida-public/AB6AXuA-y4Q_HRQyUO4O3Q4iDtuiYSEHme1WwV7orop-lQrEDDa0g1ZnqmNQ9y3UTR20ubDmct422MnXM6tM-NmyFHxxUEPxo5FrbW1VHEP49V5xRSZjvEKGDio0lNJ9TV0pasNljRvvyEm6NyJ4LiNCgOa1byoag7hLSti__t2YdQX5UFGodsffxnK_oqhfRMRkKRBiqyVxp3FHVqMacgGjZ5qTPuXj2AXC6wRc19Eqs_vO",
    ],
    sizes: [
      { label: "50ml", price: 8200 },
      { label: "100ml", price: 11000 },
    ],
    notes: {
      top: "Aged Cognac, Clove Bud",
      heart: "Tobacco Leaf, Wild Honey",
      base: "Saddle Leather, Vanilla Bean",
    },
    bestseller: true,
  },
  {
    id: "sel-marin",
    slug: "sel-marin",
    name: "Sel Marin",
    collectionLabel: "Eau de Parfum",
    category: "eau",
    family: "fresh",
    familyLabel: "Aquatic Woody",
    audience: "men",
    shortNotes: "Sea Salt, Clary Sage, Driftwood",
    description:
      "Crisp Atlantic sea salt spray and mineral ozone tempered by aromatic clary sage and sun-bleached driftwood.",
    batchNumber: "Handcrafted Batch #154",
    concentration: "Eau de Parfum",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBKHKCyavan7TC5wpFvzRXLBAWlAM3hzKbEWY47RBF9DQD_AHydy56beLsBvtKz72uNl5RNxKUIvpiunxA4uDetTFCI9Oxa62EiqGmRLCvNtIBz6goCIwKbQxfSRCHrovtzKD9GM8FWsgNNXCtzAoecA1kvLZLqTK5uJOvngWeX5-nj6pRoiOqOje88EKaFJ8ssDhFcikPiMoLEVuJGCiWoOIqZn8sQ_W-gGnOVwajg",
    gallery: [
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBKHKCyavan7TC5wpFvzRXLBAWlAM3hzKbEWY47RBF9DQD_AHydy56beLsBvtKz72uNl5RNxKUIvpiunxA4uDetTFCI9Oxa62EiqGmRLCvNtIBz6goCIwKbQxfSRCHrovtzKD9GM8FWsgNNXCtzAoecA1kvLZLqTK5uJOvngWeX5-nj6pRoiOqOje88EKaFJ8ssDhFcikPiMoLEVuJGCiWoOIqZn8sQ_W-gGnOVwajg",
    ],
    sizes: [
      { label: "50ml", price: 6200 },
      { label: "100ml", price: 8900 },
    ],
    notes: {
      top: "Sea Salt, Sicilian Lemon",
      heart: "Clary Sage, Mineral Accord",
      base: "Driftwood, White Musk",
    },
  },
  {
    id: "iris-noir",
    slug: "iris-noir",
    name: "Iris Noir",
    collectionLabel: "Extrait de Parfum",
    category: "extrait",
    family: "floral",
    familyLabel: "Floral Absolutes",
    audience: "women",
    shortNotes: "Florentine Iris, Orris Root, Ambrette",
    description:
      "Aged Florentine iris pallida root butter layered with velvety skin musk and warm ambrette seed for understated opulence.",
    batchNumber: "Handcrafted Batch #389",
    concentration: "Extrait de Parfum",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBUPrBjTlgcnubJuCN1XVl3CNLGpoJEZ0YF97eK-8VKcNcJQ0R_0z0Nei6fi6bt3uKI6THzalrfjzZMZ_DcdW0CDVLstaEPIcI8NuzryL8VpuLf8wXYsWgDlfb2XcfRgZopiK6tiTm5yqwLkxYSj4nCTyWBX4dv11kryHfsy4XrWJEonnb0QamiEwfbQwWBgk_msfLTx6sIa1zPLkDx1RqUVUv_oGGz0bD1uyOQi5wJ",
    gallery: [
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBUPrBjTlgcnubJuCN1XVl3CNLGpoJEZ0YF97eK-8VKcNcJQ0R_0z0Nei6fi6bt3uKI6THzalrfjzZMZ_DcdW0CDVLstaEPIcI8NuzryL8VpuLf8wXYsWgDlfb2XcfRgZopiK6tiTm5yqwLkxYSj4nCTyWBX4dv11kryHfsy4XrWJEonnb0QamiEwfbQwWBgk_msfLTx6sIa1zPLkDx1RqUVUv_oGGz0bD1uyOQi5wJ",
    ],
    sizes: [
      { label: "50ml", price: 12900 },
      { label: "100ml", price: 16900 },
    ],
    notes: {
      top: "Angelica Seed, Bergamot",
      heart: "Florentine Iris, Violet",
      base: "Ambrette Seed, Velvety Musk",
    },
    isNew: true,
  },
  {
    id: "signature-duo-combo",
    slug: "signature-duo-combo",
    name: "Signature Duo Combo",
    collectionLabel: "Perfume Combos",
    category: "combos",
    family: "woody",
    familyLabel: "Combo Set (2 × 50ml)",
    audience: "unisex",
    shortNotes: "Santal Noir Absolu + Cédrat Éclat (2 × 50ml)",
    description:
      "A sample pairing combining warm sandalwood depth with crisp citrus brightness — designed to demonstrate bundle merchandising for Perfume Palette.",
    batchNumber: "Sample Combo #01",
    concentration: "Duo Gift Set",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuCuEsNlRptP_0n9NRzDB0nyW8eB_p99lVdkDZszGrN-ElkeVw14sjJ1te1_zadR6nOZ_8OhaPRKIoPp-vb9wim5w41iUjYEDCzrV6xPSTDz5683QnP3v91ER07rMwfBOthYLM1w5ko8DsYdzZcqA2K8HNNj2FeaRK0W2QpeO2SKv173tiTYseeGqZenNcOYgrK-XvKUQvoI-oV7yCLQRWZGZ2OfbnUR-BW4eTsl-v6A",
    gallery: [
      "https://lh3.googleusercontent.com/aida-public/AB6AXuCuEsNlRptP_0n9NRzDB0nyW8eB_p99lVdkDZszGrN-ElkeVw14sjJ1te1_zadR6nOZ_8OhaPRKIoPp-vb9wim5w41iUjYEDCzrV6xPSTDz5683QnP3v91ER07rMwfBOthYLM1w5ko8DsYdzZcqA2K8HNNj2FeaRK0W2QpeO2SKv173tiTYseeGqZenNcOYgrK-XvKUQvoI-oV7yCLQRWZGZ2OfbnUR-BW4eTsl-v6A",
    ],
    sizes: [
      { label: "50ml", price: 12900, compareAtPrice: 16300 },
      { label: "100ml", price: 18900, compareAtPrice: 22300 },
    ],
    notes: {
      top: "Calabrian Bergamot, Cardamom",
      heart: "Mysore Sandalwood, Verbena",
      base: "Cedarwood, Amber",
    },
    isNew: true,
  },
  {
    id: "atelier-discovery-set",
    slug: "atelier-discovery-set",
    name: "Atelier Discovery Set",
    collectionLabel: "Perfume Combos",
    category: "combos",
    family: "oriental",
    familyLabel: "Discovery Set (4 × 10ml)",
    audience: "unisex",
    shortNotes: "4 Curated Travel Vials (4 × 10ml)",
    description:
      "Four sample travel vials curated across woody, floral, citrus, and amber families so clients can explore multiple fragrance directions before choosing a full bottle.",
    batchNumber: "Sample Discovery #02",
    concentration: "Discovery Box",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuADvc2KlpZ1dXgihReFSygbgjGwsP6YPGrl6jz60WTIxFkiiot1n53BDdXXS4rnNM58q3CeyUeKrh2j3g18QZSX221ry4x68pFRBSX3cDCU2etsQDQy62ogaJ5fjYrexE-fKzCU_YnK0N9Hb1JGylD8wCgSNp_x7A41RTnYqBIwsONInKk4e04WqHZums9L5hoTcS73D6I_phIMEHNd9tIFM01RIFoDbvJ01wbhTW9y",
    gallery: [
      "https://lh3.googleusercontent.com/aida-public/AB6AXuADvc2KlpZ1dXgihReFSygbgjGwsP6YPGrl6jz60WTIxFkiiot1n53BDdXXS4rnNM58q3CeyUeKrh2j3g18QZSX221ry4x68pFRBSX3cDCU2etsQDQy62ogaJ5fjYrexE-fKzCU_YnK0N9Hb1JGylD8wCgSNp_x7A41RTnYqBIwsONInKk4e04WqHZums9L5hoTcS73D6I_phIMEHNd9tIFM01RIFoDbvJ01wbhTW9y",
    ],
    sizes: [
      { label: "50ml", price: 3400, compareAtPrice: 4200 },
      { label: "100ml", price: 5900, compareAtPrice: 7200 },
    ],
    notes: {
      top: "Bergamot, Saffron, Sea Salt",
      heart: "Damask Rose, Mysore Santal",
      base: "Amber, Vetiver, White Musk",
    },
    isNew: true,
  },
];

export const DISCOVERY_SAMPLES = [
  "Santal Noir Absolu (2ml)",
  "Oud Impérial Extrait (2ml)",
  "Rose Impériale (2ml)",
  "Cédrat Éclat (2ml)",
  "Bourbon Vanille (2ml)",
  "Iris Noir (2ml)",
];

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}
