export default function ProductLogo({compact=false}:{compact?:boolean}){
 return <span className={`ss-product-logo ${compact?'ss-product-logo-compact':''}`}><svg viewBox={compact?'150 190 450 380':'150 190 1880 380'} role="img" aria-label="SponSierra" preserveAspectRatio="xMidYMid meet"><title>SponSierra</title><image href="/brand/sponsierra-ribbon-transparent.png" x="0" y="0" width="2172" height="724"/></svg></span>;
}
