import { queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";

import { listStoreProducts } from "./products.functions";

export { mapProductRow, type ProductRow } from "./product-mapper";

export const productsQueryOptions = queryOptions({
  queryKey: ["store-products"],
  queryFn: () => listStoreProducts(),
  staleTime: 1000 * 60 * 5,
});

/** Lista de produtos ativos da loja (já carregada pelo loader da raiz). */
export function useProducts() {
  return useSuspenseQuery(productsQueryOptions).data;
}

/** Versão sem suspense, mantendo o contrato Product[] | undefined. */
export function useProductsMaybe() {
  return useQuery(productsQueryOptions).data;
}

/** Estado completo da consulta, para telas que precisam exibir erros de carregamento. */
export function useProductsQueryState() {
  return useQuery(productsQueryOptions);
}
