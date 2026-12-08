import { useEffect, useRef, useState } from "react";

// Wrapper reusable: anak di dalamnya fade-in + geser naik sedikit begitu
// masuk area layar (pakai IntersectionObserver) -- baik pas halaman
// pertama dibuka (kalau sudah kelihatan) maupun pas discroll ke situ.
// Pakai `delay` (ms) untuk bikin efek staggered pada beberapa elemen
// berurutan (kartu, list, dsb).
//
// Aman dipakai di mana saja KECUALI membungkus elemen `position: fixed`
// yang perlu menutupi seluruh layar (overlay penuh) -- transform pada
// ancestor akan mengacaukan posisinya. Untuk overlay penuh layar, pakai
// animasi opacity murni tanpa transform (lihat Intro.jsx/PercentLoader.jsx).
export default function Reveal({ children, delay = 0, className = "", as: Tag = "div" }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      className={`reveal-el transition-all duration-700 ease-out ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
      } ${className}`}
      style={{ transitionDelay: visible ? `${delay}ms` : "0ms" }}
    >
      {children}
    </Tag>
  );
}