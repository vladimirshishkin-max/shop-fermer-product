import React, { createContext, useCallback, useContext, useRef, useState } from 'react';

const Ctx = createContext(null);
export const useToast = () => useContext(Ctx);

// toast('Текст') или toast('Текст', 'error')
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const id = useRef(0);

  const close = useCallback((i) => setItems((l) => l.filter((t) => t.id !== i)), []);
  const push = useCallback((message, type) => {
    const i = ++id.current;
    setItems((l) => l.concat({ id: i, message, type }));
    setTimeout(() => close(i), type === 'error' ? 6000 : 4000);
  }, [close]);

  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="toast-box">
        {items.map((t) => (
          <div key={t.id} className={'toast' + (t.type === 'error' ? ' toast-error' : '')}>
            <span>{t.message}</span>
            <button className="toast-close" onClick={() => close(t.id)}>×</button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
