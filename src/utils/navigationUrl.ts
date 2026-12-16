import { getDefaultPage, getPageByKey, NAV_PAGES, type NavPage, type NavSection } from '@/config/navigationConfig';

export interface NavigationTarget {
  page: NavPage;
  section?: NavSection;
  weaponFamilyId?: number;
}

export function readNavigationTarget(search: string): NavigationTarget {
  const params = new URLSearchParams(search);
  const anchor = params.get('section');
  const requestedPage = params.get('page');
  const pageSlug =
    requestedPage === 'legendary-weapons'
      ? anchor === 'weapon-blessing-effects'
        ? 'skills-and-spells'
        : 'weapon-panel'
      : requestedPage;
  const page = NAV_PAGES.find(({ slug }) => slug === pageSlug);
  if (!page) {
    return { page: getPageByKey(getDefaultPage()) ?? NAV_PAGES[0] };
  }

  const section = page.sections.find(({ anchorId }) => anchorId === anchor);
  const weapon = params.get('weapon');
  if (section?.anchorId === 'weapon-catalog' && weapon && /^\d+$/.test(weapon)) {
    return { page, section, weaponFamilyId: Number(weapon) };
  }
  return { page, section };
}

export function navigationUrl(href: string, { page, section, weaponFamilyId }: NavigationTarget): URL {
  const url = new URL(href);
  if (section?.anchorId !== 'weapon-blessing-effects') url.searchParams.delete('blessing');
  if (section?.anchorId === 'weapon-catalog' && weaponFamilyId !== undefined) {
    url.searchParams.set('weapon', String(weaponFamilyId));
  } else {
    url.searchParams.delete('weapon');
  }
  url.searchParams.set('page', page.slug);
  if (section) {
    url.searchParams.set('section', section.anchorId);
  } else {
    url.searchParams.delete('section');
  }
  return url;
}
