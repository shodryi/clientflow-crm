import { BrandSymbol } from "../BrandSymbol";

export function PublicBrand() {
  return (
    <div className="public-brand">
      <BrandSymbol />
      <span className="workspace-brand-text"><strong>ClientFlow.</strong><small>Mini CRM</small></span>
    </div>
  );
}

export function BrandPattern() {
  return (
    <>
      <svg className="public-brand-pattern public-brand-pattern-desktop" viewBox="24 9 272 272" fill="none" aria-hidden="true">
        <g fill="#8b9c91">
          <rect x="120" y="60" width="35" height="35" />
          <rect x="30" y="150" width="35" height="35" />
          <rect x="210" y="195" width="35" height="35" />
        </g>
        <g fill="#c1cdc0">
          <rect x="210" y="15" width="35" height="35" />
          <rect x="30" y="60" width="35" height="35" />
          <rect x="255" y="105" width="35" height="35" />
          <rect x="75" y="195" width="35" height="35" />
          <rect x="165" y="240" width="35" height="35" />
        </g>
        <g stroke="#6f8978" strokeWidth="1.5">
          <rect x="75" y="15" width="35" height="35" />
          <rect x="255" y="60" width="35" height="35" />
          <rect x="75" y="105" width="35" height="35" />
          <rect x="210" y="150" width="35" height="35" />
          <rect x="255" y="195" width="35" height="35" />
          <rect x="120" y="240" width="35" height="35" />
        </g>
        {/* Misma cuadrícula de paso 45; el color identifica el símbolo central. */}
        <g fill="#23483c">
          <rect x="120" y="105" width="35" height="35" />
          <rect x="165" y="105" width="35" height="35" />
          <rect x="120" y="150" width="35" height="35" />
        </g>
        <rect x="165" y="150" width="35" height="35" stroke="#23483c" strokeWidth="1.5" />
      </svg>
      <svg className="public-brand-pattern public-brand-pattern-mobile" viewBox="0 0 256 128" fill="none" aria-hidden="true">
        {/* Variante móvil: posiciones fijas en una cuadrícula de paso 32. */}
        <g fill="#8b9c91">
          <rect x="67" y="3" width="26" height="26" />
          <rect x="227" y="35" width="26" height="26" />
          <rect x="163" y="99" width="26" height="26" />
        </g>
        <g fill="#c1cdc0">
          <rect x="163" y="3" width="26" height="26" />
          <rect x="35" y="35" width="26" height="26" />
          <rect x="195" y="67" width="26" height="26" />
          <rect x="67" y="99" width="26" height="26" />
        </g>
        <g stroke="#6f8978" strokeWidth="1.2">
          <rect x="67" y="35" width="26" height="26" />
          <rect x="3" y="67" width="26" height="26" />
          <rect x="163" y="67" width="26" height="26" />
        </g>
        <g fill="#23483c">
          <rect x="99" y="35" width="26" height="26" />
          <rect x="131" y="35" width="26" height="26" />
          <rect x="99" y="67" width="26" height="26" />
        </g>
        <rect x="131" y="67" width="26" height="26" stroke="#23483c" strokeWidth="1.2" />
      </svg>
    </>
  );
}
