"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ActionFeedback, type FeedbackState } from "@/components/ui/ActionFeedback";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { getProductAvailability, formatCurrency } from "@/lib/products/repository";
import { catalogueProducts, type ProductCatalogueItem } from "./ProductCatalogue";
import "./product-catalogue-filters.css";

export type SortOption = "name-asc" | "name-desc" | "price-asc" | "price-desc" | "rating-desc";
export type StockFilter = "all" | "in-stock" | "low-stock" | "out-of-stock";

export interface ProductCatalogueFiltersProps {
  products?: ReadonlyArray<ProductCatalogueItem>;
}

function sortProducts(products: ProductCatalogueItem[], sort: SortOption) {
  const sorted = [...products];
  switch (sort) {
    case "name-asc":
      return sorted.sort((a, b) => a.name.localeCompare(b.name));
    case "name-desc":
      return sorted.sort((a, b) => b.name.localeCompare(a.name));
    case "price-asc":
      return sorted.sort((a, b) => a.priceCents - b.priceCents);
    case "price-desc":
      return sorted.sort((a, b) => b.priceCents - a.priceCents);
    case "rating-desc":
      return sorted.sort((a, b) => b.rating - a.rating);
    default:
      return sorted;
  }
}

function filterByStock(products: ProductCatalogueItem[], filter: StockFilter) {
  if (filter === "all") return products;
  return products.filter((p) => {
    const availability = getProductAvailability(p);
    return availability.tone === filter;
  });
}

export function ProductCatalogueFilters({ products = catalogueProducts }: ProductCatalogueFiltersProps) {
  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);

  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [sortOption, setSortOption] = useState<SortOption>("name-asc");
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);

  const categories = useMemo(() => {
    const cats = new Set(activeProducts.map((p) => p.category));
    return ["all", ...Array.from(cats).sort()];
  }, [activeProducts]);

  const filteredProducts = useMemo(() => {
    let result = activeProducts;
    if (selectedCategory !== "all") {
      result = result.filter((p) => p.category === selectedCategory);
    }
    result = filterByStock(result, stockFilter);
    result = sortProducts(result, sortOption);
    return result;
  }, [activeProducts, selectedCategory, stockFilter, sortOption]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: activeProducts.length };
    for (const p of activeProducts) {
      counts[p.category] = (counts[p.category] ?? 0) + 1;
    }
    return counts;
  }, [activeProducts]);

  return (
    <section className="catalogue-filters" aria-labelledby="catalogue-filters-title">
      <div className="catalogue-filters__header">
        <h2 id="catalogue-filters-title">Browse the collection</h2>
        <p className="catalogue-filters__count">
          {filteredProducts.length} {filteredProducts.length === 1 ? "product" : "products"}
          {selectedCategory !== "all" && <> in <strong>{selectedCategory}</strong></>}
          {stockFilter !== "all" && <> · {stockFilter.replace("-", " ")}</>}
        </p>
      </div>

      {/* Category pills */}
      <div className="catalogue-filters__pills" role="tablist" aria-label="Filter by category">
        {categories.map((cat) => (
          <button
            key={cat}
            role="tab"
            type="button"
            aria-selected={selectedCategory === cat}
            className={`catalogue-filters__pill ${selectedCategory === cat ? "catalogue-filters__pill--active" : ""}`}
            onClick={() => setSelectedCategory(cat)}
          >
            {cat === "all" ? "All" : cat}
            <span className="catalogue-filters__pill-count">{categoryCounts[cat] ?? 0}</span>
          </button>
        ))}
      </div>

      {/* Sort & stock controls */}
      <div className="catalogue-filters__controls">
        <div className="catalogue-filters__control">
          <label htmlFor="sort-select" className="catalogue-filters__label">Sort by</label>
          <select
            id="sort-select"
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value as SortOption)}
            className="catalogue-filters__select"
          >
            <option value="name-asc">Name A–Z</option>
            <option value="name-desc">Name Z–A</option>
            <option value="price-asc">Price: Low → High</option>
            <option value="price-desc">Price: High → Low</option>
            <option value="rating-desc">Highest rated</option>
          </select>
        </div>

        <div className="catalogue-filters__control">
          <label htmlFor="stock-select" className="catalogue-filters__label">Availability</label>
          <select
            id="stock-select"
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as StockFilter)}
            className="catalogue-filters__select"
          >
            <option value="all">All stock levels</option>
            <option value="in-stock">In stock only</option>
            <option value="low-stock">Low stock</option>
            <option value="out-of-stock">Out of stock</option>
          </select>
        </div>

        {(selectedCategory !== "all" || stockFilter !== "all") && (
          <button
            type="button"
            className="catalogue-filters__clear"
            onClick={() => {
              setSelectedCategory("all");
              setStockFilter("all");
              setSortOption("name-asc");
              setFeedback({ tone: "success", message: "Filters cleared." });
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      <ActionFeedback state={feedback} />

      {/* Product grid */}
      {filteredProducts.length === 0 ? (
        <Card
          className="catalogue-filters__empty-card"
          eyebrow="No matches"
          title="No products match the current filters"
          tone="accent"
          footer={
            <Button
              size="medium"
              variant="secondary"
              type="button"
              onClick={() => {
                setSelectedCategory("all");
                setStockFilter("all");
              }}
            >
              Reset filters
            </Button>
          }
        >
          <p>Try widening your category or availability selection to see more results.</p>
        </Card>
      ) : (
        <div className="catalogue-filters__grid" aria-label="Filtered products">
          {filteredProducts.map((product) => {
            const availability = getProductAvailability(product);
            const availabilityClassName = `product-card__status--${availability.tone}`;
            return (
              <article className="catalogue-filters__card" key={product.slug}>
                <div className="catalogue-filters__card-media">
                  <Link
                    className="catalogue-filters__card-link"
                    href={`/products/${product.slug}`}
                    aria-label={`View details for ${product.name}`}
                  >
                    <Image
                      src={product.imageSrc}
                      alt={product.imageAlt}
                      width={400}
                      height={400}
                      loading="lazy"
                      className="catalogue-filters__card-image"
                    />
                  </Link>
                  <span className={`product-card__status ${availabilityClassName}`}>
                    {availability.label}
                  </span>
                </div>
                <div className="catalogue-filters__card-body">
                  <p className="catalogue-filters__card-category">{product.category}</p>
                  <h3>
                    <Link
                      className="catalogue-filters__card-title"
                      href={`/products/${product.slug}`}
                    >
                      {product.name}
                    </Link>
                  </h3>
                  <p className="catalogue-filters__card-desc">{product.description}</p>
                  <div className="catalogue-filters__card-footer">
                    <strong className="catalogue-filters__card-price">
                      {formatCurrency(product.priceCents)}
                    </strong>
                    <span className="catalogue-filters__card-rating">
                      ★ {product.rating.toFixed(1)}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
