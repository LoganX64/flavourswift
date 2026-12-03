import { Link, useLocation } from "react-router-dom";

// Custom SVG Icons for Brands (since lucide-react removed brand icons)
const FacebookIcon = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
  </svg>
);

const TwitterIcon = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" />
  </svg>
);

const InstagramIcon = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

const YoutubeIcon = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
    <path d="m10 15 5-3-5-3z" />
  </svg>
);

export const Footer = () => {
  const { pathname } = useLocation();
  const hasCreamBandAbove = pathname === "/" || pathname === "/about";

  return (
    <footer
      className={
        hasCreamBandAbove ? "w-full bg-[#FFF4E8]" : "w-full mt-12 bg-background"
      }
    >
      {/* Wavy top edge transitioning into dark charcoal footer */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 24"
        preserveAspectRatio="none"
        className="block h-4 w-full sm:h-5"
      >
        <path
          d="M0 12C120 4 240 18 360 10C480 2 600 16 720 9C840 2 960 17 1080 10C1200 3 1320 16 1440 8V24H0Z"
          fill="#262324"
        />
      </svg>

      {/* Main Footer */}
      <div className="bg-[#262324] pb-16 text-neutral-100 md:pb-0">
        <div className="container mx-auto px-4 pb-8 pt-7 sm:px-6 md:pt-8 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-[1.45fr_1fr_1fr_1fr] lg:gap-12">
            {/* Column 1: Brand & Social */}
            <div className="flex flex-col gap-5">
              <Link to="/" className="flex w-fit items-center gap-2">
                <img
                  src="/assets/flavorswift-icon.webp"
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-7 w-auto shrink-0 object-contain"
                />
                <span className="font-heading text-xl font-bold text-[#F97316]">
                  FlavorSwift
                </span>
              </Link>
              <p className="max-w-xs text-sm leading-relaxed text-neutral-300">
                Eat what you love, where you love, when you love. Find the local
                flavors you crave, all at the tap of a button.
              </p>
              <div className="flex items-center gap-3">
                <a
                  href="#"
                  aria-label="Facebook"
                  className="rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-[#F97316] hover:text-white"
                >
                  <FacebookIcon className="size-4" />
                </a>
                <a
                  href="#"
                  aria-label="Twitter"
                  className="rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-[#F97316] hover:text-white"
                >
                  <TwitterIcon className="size-4" />
                </a>
                <a
                  href="#"
                  aria-label="Instagram"
                  className="rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-[#F97316] hover:text-white"
                >
                  <InstagramIcon className="size-4" />
                </a>
                <a
                  href="#"
                  aria-label="YouTube"
                  className="rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-[#F97316] hover:text-white"
                >
                  <YoutubeIcon className="size-4" />
                </a>
              </div>
            </div>

            {/* Column 2: Company */}
            <div>
              <h4 className="mb-3.5 font-heading text-base font-bold text-white">
                Company
              </h4>
              <ul className="flex flex-col gap-2.5 text-sm text-neutral-300">
                <li>
                  <Link
                    to="/about"
                    className="transition-colors hover:text-[#F97316]"
                  >
                    About Us
                  </Link>
                </li>
                <li>
                  <Link
                    to="/careers"
                    className="transition-colors hover:text-[#F97316]"
                  >
                    Careers
                  </Link>
                </li>
                <li>
                  <Link
                    to="/contact"
                    className="transition-colors hover:text-[#F97316]"
                  >
                    Contact
                  </Link>
                </li>
                <li>
                  <Link
                    to="/blog"
                    className="transition-colors hover:text-[#F97316]"
                  >
                    Blog
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 3: For Customers */}
            <div>
              <h4 className="mb-3.5 font-heading text-base font-bold text-white">
                For Customers
              </h4>
              <ul className="flex flex-col gap-2.5 text-sm text-neutral-300">
                <li>
                  <Link
                    to="/support"
                    className="transition-colors hover:text-[#F97316]"
                  >
                    Support
                  </Link>
                </li>
                <li>
                  <Link
                    to="/safety"
                    className="transition-colors hover:text-[#F97316]"
                  >
                    Safety Concerns
                  </Link>
                </li>
                <li>
                  <Link
                    to="/faq"
                    className="transition-colors hover:text-[#F97316]"
                  >
                    FAQs
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 4: Legal */}
            <div>
              <h4 className="mb-3.5 font-heading text-base font-bold text-white">
                Legal
              </h4>
              <ul className="flex flex-col gap-2.5 text-sm text-neutral-300">
                <li>
                  <Link
                    to="/privacy"
                    className="transition-colors hover:text-[#F97316]"
                  >
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link
                    to="/terms"
                    className="transition-colors hover:text-[#F97316]"
                  >
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link
                    to="/cookies"
                    className="transition-colors hover:text-[#F97316]"
                  >
                    Cookie Policy
                  </Link>
                </li>
                <li>
                  <Link
                    to="/accessibility"
                    className="transition-colors hover:text-[#F97316]"
                  >
                    Accessibility
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-9 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-5 text-xs text-neutral-300 sm:flex-row sm:text-sm">
            <p>
              &copy; {new Date().getFullYear()} FlavorSwift. All rights
              reserved.
            </p>
            <div className="flex gap-4">
              <span>Made with love for food.</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
