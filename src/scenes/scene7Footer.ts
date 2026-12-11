import { portfolioContent } from '../content';

export function initScene7Footer(): void {
  const signoff = document.getElementById('footer-signoff');
  const linkedin = document.getElementById('link-linkedin') as HTMLAnchorElement | null;
  const github = document.getElementById('link-github') as HTMLAnchorElement | null;
  const email = document.getElementById('link-email') as HTMLAnchorElement | null;
  const copy = document.getElementById('footer-copy');

  if (signoff) signoff.textContent = portfolioContent.footer.signOff;
  if (linkedin) linkedin.href = portfolioContent.footer.links.linkedin;
  if (github) github.href = portfolioContent.footer.links.github;
  if (email) email.href = portfolioContent.footer.links.email;
  if (copy) copy.textContent = `© ${portfolioContent.meta.year} ${portfolioContent.meta.name}`;
}
