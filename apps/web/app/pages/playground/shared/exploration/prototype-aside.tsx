import { type ReactNode, createContext, useContext } from 'react';
import { createPortal } from 'react-dom';

const PrototypeAsideContext = createContext<HTMLElement | null>(null);

export const PrototypeAsideProvider = PrototypeAsideContext.Provider;

interface PrototypeAsideProps {
  children: ReactNode;
}

export function PrototypeAside({ children }: PrototypeAsideProps) {
  const slot = useContext(PrototypeAsideContext);
  return slot ? createPortal(children, slot) : null;
}
