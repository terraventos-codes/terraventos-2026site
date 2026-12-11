/**
 * E-mail de contato protegido contra robôs de spam.
 *
 * O endereço nunca aparece inteiro no HTML nem no código: o usuário e o domínio
 * ficam separados, o "@" é um elemento à parte e o link mailto: só é montado no
 * clique. Quem lê a página vê e copia o e-mail normalmente.
 */
const USER = ['in', 'fo'];
const DOMAIN = ['terra', 'ventos', '.', 'com'];

type Props = { className?: string };

export default function ProtectedEmail({ className }: Props) {
  const user = USER.join('');
  const domain = DOMAIN.join('');

  return (
    <a
      href="#contato-email"
      className={className}
      rel="nofollow"
      onClick={(e) => {
        e.preventDefault();
        window.location.href = `mailto:${user}${String.fromCharCode(64)}${domain}`;
      }}
    >
      {user}
      <span>&#64;</span>
      {domain}
    </a>
  );
}
