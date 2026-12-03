// import { useEffect, useState } from "react";

// export function useAnimatedCodeStream(targetCode = "", isStreaming = false) {
//   const [displayedCode, setDisplayedCode] = useState(targetCode);

//   useEffect(() => {
//     if (!isStreaming) {
//       setDisplayedCode(targetCode);
//       return;
//     }

//     if (typeof targetCode !== "string") return;

//     // Reset if a new file or shorter buffer arrived
//     if (targetCode.length < displayedCode.length) {
//       setDisplayedCode(targetCode);
//       return;
//     }

//     if (displayedCode === targetCode) return;

//     const timer = setTimeout(() => {
//       const remaining = targetCode.length - displayedCode.length;
//       const step = remaining > 500 ? 32 : remaining > 160 ? 12 : 5;
//       setDisplayedCode(targetCode.slice(0, displayedCode.length + step));
//     }, 14);

//     return () => clearTimeout(timer);
//   }, [targetCode, displayedCode, isStreaming]);

//   return displayedCode;
// }

import { useEffect, useState } from "react";

export function useAnimatedCodeStream(targetCode = "", isStreaming = false) {
  const normalizedTarget = typeof targetCode === "string" ? targetCode : "";
  const [displayedCode, setDisplayedCode] = useState(normalizedTarget);

  useEffect(() => {
    const safeDisplayed = typeof displayedCode === "string" ? displayedCode : "";

    if (!isStreaming) {
      if (safeDisplayed !== normalizedTarget) {
        setDisplayedCode(normalizedTarget);
      }
      return;
    }

    if (normalizedTarget.length < safeDisplayed.length) {
      setDisplayedCode(normalizedTarget);
      return;
    }

    if (safeDisplayed === normalizedTarget) return;

    const timer = setTimeout(() => {
      const remaining = normalizedTarget.length - safeDisplayed.length;
      const step = remaining > 500 ? 32 : remaining > 160 ? 12 : 5;
      setDisplayedCode(normalizedTarget.slice(0, safeDisplayed.length + step));
    }, 14);

    return () => clearTimeout(timer);
  }, [normalizedTarget, displayedCode, isStreaming]);

  return typeof displayedCode === "string" ? displayedCode : "";
}