import React from "react";
import VibeRagWidget from "./VibeRagWidget";

class RagWidgetBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(err) {
    console.error("VibeRagWidget error:", err);
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

export default function MarketplaceLayout({
  page = "home",
  listingSlug = "",
  listingTitle = "",
  children,
}) {
  return (
    <div className="relative min-h-screen">
      {children}
      <RagWidgetBoundary>
        <VibeRagWidget
          pageContext={{
            page,
            listingSlug,
            listingTitle,
          }}
        />
      </RagWidgetBoundary>
    </div>
  );
}