import { createContext, useContext } from 'react';

export const ReduceMotion = createContext(true);
export const useReducedMotion = () => useContext(ReduceMotion);
