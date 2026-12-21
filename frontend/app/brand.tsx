const first = 'Code';
const second = 'Fledge';
export const productName = first + second;

export function Logo() {
  return (
    <span className="cvLogo">
      <img src="/icon.svg?v=codefledge-1" alt="" width="40" height="40" />
      <span className="cvWord">{first}<b>{second}</b></span>
    </span>
  );
}
