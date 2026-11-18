export function getContextualSuggestions(selectedCode = "") {
  const code = selectedCode.trim();

  // 1. Highlighted Tailwind colors, gradients, or backgrounds
  if (/(bg-|text-|from-|to-|border-|shadow-)/.test(code)) {
    return [
      {
        label: "Modern Gradient",
        prompt:
          "Upgrade the colors to a sleek modern indigo-to-violet gradient with subtle border glow",
      },
      {
        label: "Glassmorphism",
        prompt:
          "Apply a frosted glassmorphism effect (backdrop-blur-md, translucent background, subtle border)",
      },
      {
        label: "High Contrast",
        prompt:
          "Improve visual hierarchy and contrast with cleaner zinc/slate tones",
      },
      {
        label: "Hover Effects",
        prompt:
          "Add smooth hover transitions and interactive focus states",
      },
    ];
  }

  // 2. Highlighted layout / container tags
  if (/<(div|section|header|footer|nav|main|ul)\b/i.test(code)) {
    return [
      {
        label: "Make Responsive",
        prompt:
          "Optimize mobile, tablet, and desktop responsiveness using Tailwind breakpoints",
      },
      {
        label: "Polish Spacing",
        prompt:
          "Refine padding, gap, alignment, and visual hierarchy",
      },
      {
        label: "Add Motion",
        prompt:
          "Add subtle entrance/hover animations using Tailwind transitions",
      },
      {
        label: "Clean Structure",
        prompt:
          "Clean up and structure this JSX block cleanly",
      },
    ];
  }

  // 3. Highlighted interactive elements (buttons, links, inputs)
  if (/<(button|a|input|form)\b/i.test(code)) {
    return [
      {
        label: "Premium Button Style",
        prompt:
          "Style with modern gradient, shadow glow, active scale, and focus ring",
      },
      {
        label: "Add Icon",
        prompt:
          "Enhance with a clean Lucide icon and proper gap alignment",
      },
      {
        label: "Interactive States",
        prompt:
          "Add clean disabled, focus, and hover/active states",
      },
    ];
  }

  // 4. Default fallback for JS hooks, handlers, or copy
  return [
    {
      label: "Improve & Polish",
      prompt:
        "Improve code quality, readability, and edge-case handling",
    },
    {
      label: "Rewrite Copy",
      prompt:
        "Rewrite the text copy to sound sharper, modern, and conversion-focused",
    },
    {
      label: "Add Error Handling",
      prompt:
        "Add safe null checks and clean state handling",
    },
  ];
}