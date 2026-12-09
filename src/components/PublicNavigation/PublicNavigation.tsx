import PublicNavBar from "./_components/PublicNavBar";
import PublicNavBarSpacer from "./_components/PublicNavBarSpacer";

interface PublicNavigationProps {
  /**
   * Renders the spacer that reserves the space the fixed nav bar covers,
   * instead of the nav bar itself.
   */
  spacer?: boolean;
}

// The public pages' nav bar. The layout renders the bar once, and each page
// renders the spacer first so its content starts below the bar.
export default function PublicNavigation({
  spacer = false,
}: PublicNavigationProps) {
  return spacer ? <PublicNavBarSpacer /> : <PublicNavBar />;
}
