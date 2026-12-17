import { createFileRoute } from "@tanstack/react-router";

import { AboutFaq } from "@/components/store/AboutFaq";
import { BenefitsBar } from "@/components/store/BenefitsBar";
import { BestSellers } from "@/components/store/BestSellers";
import { BrandsRow } from "@/components/store/BrandsRow";
import { CustomerGallery } from "@/components/store/CustomerGallery";
import { CategoryStrip } from "@/components/store/CategoryStrip";
import { HeroCarousel } from "@/components/store/HeroCarousel";
import { ProductCarousel } from "@/components/store/ProductCarousel";
import { PromoGrid } from "@/components/store/PromoGrid";
import { SectionTitle } from "@/components/store/SectionTitle";
import { productsByTag } from "@/data/catalog";
import { useProductsQueryState } from "@/lib/products";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Gálbano Tech — Tecnologia premium com ofertas exclusivas" },
      {
        name: "description",
        content:
          "Smartphones, notebooks, smart TVs, games e acessórios com preços especiais. Monte seu carrinho e finalize pelo WhatsApp.",
      },
      { property: "og:title", content: "Gálbano Tech — Tecnologia premium com ofertas exclusivas" },
      {
        property: "og:description",
        content: "Smartphones, notebooks, smart TVs, games e acessórios. Finalize seu pedido pelo WhatsApp.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  // Render the storefront shell and hero immediately; product data can hydrate in the background.
  // Suspending the whole route here briefly exposed the root footer before the homepage mounted.
  const { data: productsData, isError: productsError } = useProductsQueryState();
  const products = productsData ?? [];
  const offers = productsByTag(products, "oferta")
    .slice()
    .sort((a, b) => (b.oldPrice ?? b.price) - b.price - ((a.oldPrice ?? a.price) - a.price));
  const featured = productsByTag(products, "destaque");
  const launches = productsByTag(products, "lancamento");

  return (
    <div className="space-y-14 pb-6 sm:space-y-20">
      <HeroCarousel />
      <CategoryStrip />

      {productsError && (
        <p role="status" className="container-store -mb-8 rounded-xl border border-border bg-panel px-4 py-3 text-sm text-muted-foreground">
          Não foi possível carregar os produtos agora. Tente novamente em instantes.
        </p>
      )}

      <section className="container-store">
        <SectionTitle eyebrow="Black November" title="Melhores ofertas" />
        <ProductCarousel products={offers} />
      </section>

      <PromoGrid />
      <BenefitsBar />

      <section className="container-store">
        <SectionTitle eyebrow="Seleção Gálbano" title="Produtos em destaque" />
        <ProductCarousel products={featured} />
      </section>

      <BestSellers />

      <section className="container-store">
        <SectionTitle eyebrow="Novidades" title="Lançamentos" />
        {launches.length > 0 ? (
          <ProductCarousel products={launches} />
        ) : (
          <p className="rounded-2xl border border-border bg-panel px-5 py-8 text-center text-sm text-muted-foreground">Novidades em breve. Estamos preparando os próximos lançamentos.</p>
        )}
      </section>

      <BrandsRow />
      <CustomerGallery />
      <AboutFaq />
    </div>
  );
}
