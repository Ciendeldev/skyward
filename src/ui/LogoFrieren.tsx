import original from '../arte/chibi/frieren.png'

/** Marca decorativa: el nombre accesible lo aporta el texto Skyward de al lado. */
export function LogoFrieren({ tam = 44 }: { tam?: number }) {
  return <img className="logo-frieren" src={original} width={tam} height={tam} alt="" aria-hidden="true" draggable={false} />
}
