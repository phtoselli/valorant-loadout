import type ptBR from './locales/pt-BR';

/** Same keys as the pt-BR source, every leaf a string: other locales must match it exactly. */
type Leaves<T> = { [K in keyof T]: T[K] extends string ? string : Leaves<T[K]> };

export type Dict = Leaves<typeof ptBR>;
