// // import { useSandpack } from '@codesandbox/sandpack-react';
// // import React, { useEffect } from 'react';

// // const SandpackErrorMonitor = ({onErrorChange}) => {
// //     const { sandpack } = useSandpack();
// //     const { error } = sandpack;

// //     useEffect(()=>{
// //         if(error){
// //             const msg = error.message || "";
// //             const isNetworkError = 
// //             msg.includes("Failed to fetch") ||
// //             msg.includes("col.csbops.io") ||
// //             msg.includes("ERR_CONNECTION_TIMED_OUT") ||
// //             msg.includes("net::ERR");

// //             if(isNetworkError){
// //                 onErrorChange(false);
// //                 return;
// //             }
// //         }
// //         onErrorChange(true)
// //     },[error, onErrorChange])

// //     return null
// // }

// // export default SandpackErrorMonitor


// import { useSandpack } from '@codesandbox/sandpack-react';
// import React, { useEffect } from 'react';
// import { useAppContext } from '../context/AppContext';

// const SandpackErrorMonitor = ({ onErrorChange }) => {
//   const { sandpack } = useSandpack();
//   const { error } = sandpack;
//   const { reportDebuggerError, setDebuggerErrors } = useAppContext();

//   useEffect(() => {
//     if (error) {
//       const msg = error.message || '';
//       const isNetworkError =
//         msg.includes('Failed to fetch') ||
//         msg.includes('col.csbops.io') ||
//         msg.includes('ERR_CONNECTION_TIMED_OUT') ||
//         msg.includes('net::ERR');

//       if (isNetworkError) {
//         onErrorChange?.(false);
//         return;
//       }

//       onErrorChange?.(true);

//       // Push real Sandpack compilation/runtime error to the AI Debugger
//       reportDebuggerError({
//         file: error.path || '/App.js',
//         line: error.line || 1,
//         type: 'COMPILATION ERROR',
//         message: msg,
//         aiDiagnosis: 'Compilation or runtime error detected in live Sandpack preview.',
//       });
//     } else {
//       onErrorChange?.(false);
//       // Clear compilation errors once Sandpack builds cleanly
//       setDebuggerErrors((prev) => prev.filter((e) => e.type !== 'COMPILATION ERROR'));
//     }
//   }, [error, onErrorChange, reportDebuggerError, setDebuggerErrors]);

//   return null;
// };

// export default SandpackErrorMonitor;


// import { useSandpack } from '@codesandbox/sandpack-react';
// import React, { useEffect } from 'react';
// import { useAppContext } from '../context/AppContext';

// function extractErrorLocation(error, projectFiles = {}) {
//   let file = error.path || '';
//   let line = Number(error.line) || null;
//   let column = Number(error.column) || null;

//   const combinedText = `${error.message || ''}\n${error.stack || ''}`;
//   const availablePaths = Object.keys(projectFiles);

//   // 1. Match any file path in the stack trace or error message (with or without leading slash)
//   const fileLineMatch = combinedText.match(
//     /(?:\/)?([a-zA-Z0-9_./-]+\.(?:js|jsx|ts|tsx|css)):(\d+)(?::(\d+))?/
//   );
//   if (fileLineMatch) {
//     const matchedPath = fileLineMatch[1].startsWith('/')
//       ? fileLineMatch[1]
//       : `/${fileLineMatch[1]}`;

//     if (availablePaths.includes(matchedPath)) {
//       file = matchedPath;
//     } else if (!file) {
//       file = matchedPath;
//     }

//     if (!line) line = parseInt(fileLineMatch[2], 10);
//     if (!column && fileLineMatch[3]) column = parseInt(fileLineMatch[3], 10);
//   }

//   // 2. If React threw "Element type is invalid" without a stack file, check imports in /App.js
//   if (!file && combinedText.includes('Element type is invalid')) {
//     const appCode =
//       typeof projectFiles['/App.js'] === 'string'
//         ? projectFiles['/App.js']
//         : projectFiles['/App.js']?.code || '';

//     const importMatches = [...appCode.matchAll(/import\s+.*?\s+from\s+['"]\.\/([^'"]+)['"]/g)];
//     for (const match of importMatches) {
//       const candidate = `/${match[1].replace(/\.(js|jsx)$/, '')}`;
//       const matchedFile = availablePaths.find(
//         (p) => p === candidate || p === `${candidate}.js` || p === `${candidate}.jsx`
//       );
//       if (matchedFile && matchedFile !== '/styles.css') {
//         file = matchedFile;
//         const importLineIdx = appCode.split('\n').findIndex((l) => l.includes(match[0]));
//         if (importLineIdx !== -1 && !line) line = importLineIdx + 1;
//         break;
//       }
//     }
//   }

//   // 3. Fallback line patterns like "(14:22)" or "Line 14"
//   if (!line) {
//     const parenMatch = combinedText.match(/\((\d+):(\d+)\)/);
//     if (parenMatch) {
//       line = parseInt(parenMatch[1], 10);
//       column = parseInt(parenMatch[2], 10);
//     } else {
//       const wordMatch = combinedText.match(/\bline\s+(\d+)\b/i);
//       if (wordMatch) line = parseInt(wordMatch[1], 10);
//     }
//   }

//   // Ensure leading slash so it always matches Sandpack's file keys (e.g. "/Todo.js")
//   const normalizedFile = file
//     ? file.startsWith('/')
//       ? file
//       : `/${file}`
//     : '/App.js';

//   return {
//     file: normalizedFile,
//     line: line || 1,
//     column: column || 1,
//   };
// }

// const SandpackErrorMonitor = ({ onErrorChange }) => {
//   const { sandpack } = useSandpack();
//   const { error, files } = sandpack;
//   const { reportDebuggerError, setDebuggerErrors } = useAppContext();

//   useEffect(() => {
//     if (error) {
//       const msg = error.message || '';
//       const isNetworkError =
//         msg.includes('Failed to fetch') ||
//         msg.includes('col.csbops.io') ||
//         msg.includes('ERR_CONNECTION_TIMED_OUT') ||
//         msg.includes('net::ERR');

//       if (isNetworkError) {
//         onErrorChange?.(false);
//         return;
//       }

//       onErrorChange?.(true);

//       const { file, line, column } = extractErrorLocation(error, files);

//       reportDebuggerError({
//         file,
//         line,
//         column,
//         type: 'COMPILATION ERROR',
//         message: msg,
//         stackTrace: error.stack || '',
//         aiDiagnosis: `Detected issue in ${file} at line ${line}, column ${column}.`,
//       });
//     } else {
//       onErrorChange?.(false);
//       setDebuggerErrors((prev) =>
//         prev.filter((e) => e.type !== 'COMPILATION ERROR')
//       );
//     }
//   }, [error, files, onErrorChange, reportDebuggerError, setDebuggerErrors]);

//   return null;
// };

// export default SandpackErrorMonitor;



// import { useSandpack } from '@codesandbox/sandpack-react';
// import React, { useEffect } from 'react';
// import { useAppContext } from '../context/AppContext';

// function extractErrorLocation(error, projectFiles = {}) {
//   let file = error.path || '';
//   let line = Number(error.line) || null;
//   let column = Number(error.column) || null;

//   const combinedText = `${error.message || ''}\n${error.stack || ''}`;
//   const availablePaths = Object.keys(projectFiles);

//   const fileLineMatch = combinedText.match(
//     /(?:\/)?([a-zA-Z0-9_./-]+\.(?:js|jsx|ts|tsx|css)):(\d+)(?::(\d+))?/
//   );
//   if (fileLineMatch) {
//     const matchedPath = fileLineMatch[1].startsWith('/')
//       ? fileLineMatch[1]
//       : `/${fileLineMatch[1]}`;

//     if (availablePaths.includes(matchedPath)) {
//       file = matchedPath;
//     } else if (!file) {
//       file = matchedPath;
//     }

//     if (!line) line = parseInt(fileLineMatch[2], 10);
//     if (!column && fileLineMatch[3]) column = parseInt(fileLineMatch[3], 10);
//   }

//   if (!file && combinedText.includes('Element type is invalid')) {
//     const appCode =
//       typeof projectFiles['/App.js'] === 'string'
//         ? projectFiles['/App.js']
//         : projectFiles['/App.js']?.code || '';

//     const importMatches = [...appCode.matchAll(/import\s+.*?\s+from\s+['"]\.\/([^'"]+)['"]/g)];
//     for (const match of importMatches) {
//       const candidate = `/${match[1].replace(/\.(js|jsx)$/, '')}`;
//       const matchedFile = availablePaths.find(
//         (p) => p === candidate || p === `${candidate}.js` || p === `${candidate}.jsx`
//       );
//       if (matchedFile && matchedFile !== '/styles.css') {
//         file = matchedFile;
//         const importLineIdx = appCode.split('\n').findIndex((l) => l.includes(match[0]));
//         if (importLineIdx !== -1 && !line) line = importLineIdx + 1;
//         break;
//       }
//     }
//   }

//   if (!line) {
//     const parenMatch = combinedText.match(/\((\d+):(\d+)\)/);
//     if (parenMatch) {
//       line = parseInt(parenMatch[1], 10);
//       column = parseInt(parenMatch[2], 10);
//     } else {
//       const wordMatch = combinedText.match(/\bline\s+(\d+)\b/i);
//       if (wordMatch) line = parseInt(wordMatch[1], 10);
//     }
//   }

//   const normalizedFile = file
//     ? file.startsWith('/')
//       ? file
//       : `/${file}`
//     : '/App.js';

//   return {
//     file: normalizedFile,
//     line: line || 1,
//     column: column || 1,
//   };
// }

// const SandpackErrorMonitor = ({ onErrorChange }) => {
//   const { sandpack } = useSandpack();
//   const { error, files } = sandpack;
//   const { reportDebuggerError, setDebuggerErrors } = useAppContext();

//   useEffect(() => {
//     // If code compiles cleanly, clear error immediately
//     if (!error) {
//       onErrorChange?.(false);
//       setDebuggerErrors((prev) =>
//         prev.filter((e) => e.type !== 'COMPILATION ERROR')
//       );
//       return;
//     }

//     const msg = error.message || '';
//     const isNetworkError =
//       msg.includes('Failed to fetch') ||
//       msg.includes('col.csbops.io') ||
//       msg.includes('ERR_CONNECTION_TIMED_OUT') ||
//       msg.includes('net::ERR');

//     if (isNetworkError) {
//       onErrorChange?.(false);
//       return;
//     }

//     // Wait 1.5s after user stops typing before surfacing the error
//     const debounceTimer = setTimeout(() => {
//       onErrorChange?.(true);

//       const { file, line, column } = extractErrorLocation(error, files);

//       reportDebuggerError({
//         file,
//         line,
//         column,
//         type: 'COMPILATION ERROR',
//         message: msg,
//         stackTrace: error.stack || '',
//         aiDiagnosis: `Detected issue in ${file} at line ${line}, column ${column}.`,
//       });
//     }, 1500);

//     return () => clearTimeout(debounceTimer);
//   }, [error, files, onErrorChange, reportDebuggerError, setDebuggerErrors]);

//   return null;
// };

// export default SandpackErrorMonitor;




// import { useSandpack } from '@codesandbox/sandpack-react';
// import React, { useEffect, useRef } from 'react';
// import { useAppContext } from '../context/AppContext';

// function extractErrorLocation(error, projectFiles = {}) {
//   let file = error.path || '';
//   let line = Number(error.line) || null;
//   let column = Number(error.column) || null;

//   const combinedText = `${error.message || ''}\n${error.stack || ''}`;
//   const availablePaths = Object.keys(projectFiles);

//   // 1. Check React's "Check the render method of 'ComponentName'" hint first
//   const renderMethodMatch = combinedText.match(
//     /Check the render method of ['"]([a-zA-Z0-9_]+)['"]/
//   );
//   if (renderMethodMatch) {
//     const compName = renderMethodMatch[1];
//     const matchedCompFile = availablePaths.find((p) =>
//       new RegExp(`/${compName}\\.(js|jsx|ts|tsx)$`, 'i').test(p)
//     );
//     if (matchedCompFile) {
//       file = matchedCompFile;
//     }
//   }

//   // 2. Match explicit file:line:col in stack trace or error message
//   if (!file || !line) {
//     const fileLineMatch = combinedText.match(
//       /(?:\/)?([a-zA-Z0-9_./-]+\.(?:js|jsx|ts|tsx|css)):(\d+)(?::(\d+))?/
//     );
//     if (fileLineMatch) {
//       const matchedPath = fileLineMatch[1].startsWith('/')
//         ? fileLineMatch[1]
//         : `/${fileLineMatch[1]}`;

//       if (!file && availablePaths.includes(matchedPath)) {
//         file = matchedPath;
//       } else if (!file) {
//         file = matchedPath;
//       }

//       if (!line) line = parseInt(fileLineMatch[2], 10);
//       if (!column && fileLineMatch[3]) column = parseInt(fileLineMatch[3], 10);
//     }
//   }

//   // 3. Fallback line patterns like "(14:22)" or "Line 14"
//   if (!line) {
//     const parenMatch = combinedText.match(/\((\d+):(\d+)\)/);
//     if (parenMatch) {
//       line = parseInt(parenMatch[1], 10);
//       column = parseInt(parenMatch[2], 10);
//     } else {
//       const wordMatch = combinedText.match(/\bline\s+(\d+)\b/i);
//       if (wordMatch) line = parseInt(wordMatch[1], 10);
//     }
//   }

//   const normalizedFile = file
//     ? file.startsWith('/')
//       ? file
//       : `/${file}`
//     : '/App.js';

//   return {
//     file: normalizedFile,
//     line: line || 1,
//     column: column || 1,
//   };
// }

// const SandpackErrorMonitor = ({ onErrorChange }) => {
//   const { sandpack } = useSandpack();
//   const { error, files } = sandpack;
//   const { reportDebuggerError, setDebuggerErrors } = useAppContext();

//   // Keep latest files in a ref so changes to files don't re-trigger the error effect loop
//   const filesRef = useRef(files);
//   useEffect(() => {
//     filesRef.current = files;
//   }, [files]);

//   const lastReportedSignatureRef = useRef('');

//   useEffect(() => {
//     if (!error) {
//       lastReportedSignatureRef.current = '';
//       onErrorChange?.(false);
//       setDebuggerErrors((prev) =>
//         prev.length === 0 ? prev : prev.filter((e) => e.type !== 'COMPILATION ERROR')
//       );
//       return;
//     }

//     const msg = error.message || '';
//     const isNetworkError =
//       msg.includes('Failed to fetch') ||
//       msg.includes('col.csbops.io') ||
//       msg.includes('ERR_CONNECTION_TIMED_OUT') ||
//       msg.includes('net::ERR');

//     if (isNetworkError) {
//       onErrorChange?.(false);
//       return;
//     }

//     const debounceTimer = setTimeout(() => {
//       const { file, line, column } = extractErrorLocation(error, filesRef.current);
//       const signature = `${file}:${line}:${msg}`;

//       if (lastReportedSignatureRef.current === signature) return;
//       lastReportedSignatureRef.current = signature;

//       onErrorChange?.(true);

//       reportDebuggerError({
//         file,
//         line,
//         column,
//         type: 'COMPILATION ERROR',
//         message: msg,
//         stackTrace: error.stack || '',
//         aiDiagnosis: `Detected issue in ${file} at line ${line}, column ${column}.`,
//       });
//     }, 1500);

//     return () => clearTimeout(debounceTimer);
//   }, [error, onErrorChange, reportDebuggerError, setDebuggerErrors]);

//   return null;
// };

// export default SandpackErrorMonitor;


import { useSandpack } from '@codesandbox/sandpack-react';
import React, { useEffect, useRef } from 'react';
import { useAppContext } from '../context/AppContext';

function cleanErrorMessage(rawMessage = '') {
  // Unwrap Sandpack's "Cannot assign to read only property 'message' of object 'SyntaxError: ...'"
  const wrappedSyntaxMatch = rawMessage.match(
    /Cannot assign to read only property 'message' of object '([\s\S]+)'$/
  );
  if (wrappedSyntaxMatch) {
    return wrappedSyntaxMatch[1].trim();
  }
  return rawMessage;
}

function extractErrorLocation(error, projectFiles = {}) {
  let file = '';
  let line = Number(error.line) || null;
  let column = Number(error.column) || null;

  const cleanedMsg = cleanErrorMessage(error.message || '');
  const combinedText = `${cleanedMsg}\n${error.stack || ''}`;
  const availablePaths = Object.keys(projectFiles);

  // 1. Check if React threw "Element type is invalid ... but got: object/undefined"
  // Scan imported files in /App.js to find any empty file or missing default export
  if (combinedText.includes('Element type is invalid')) {
    const appEntry = projectFiles['/App.js'];
    const appCode =
      typeof appEntry === 'string' ? appEntry : appEntry?.code || '';

    const importMatches = [
      ...appCode.matchAll(/import\s+(\w+)\s+from\s+['"](\.[^'"]+)['"]/g),
    ];

    for (const match of importMatches) {
      const importPath = match[2].replace(/^\.\//, '');
      const candidates = [
        `/${importPath}`,
        `/${importPath}.js`,
        `/${importPath}.jsx`,
        `/${importPath}/index.js`,
      ];

      const targetPath = availablePaths.find((p) => candidates.includes(p));
      if (!targetPath || targetPath.endsWith('.css')) continue;

      const targetEntry = projectFiles[targetPath];
      const targetCode =
        typeof targetEntry === 'string'
          ? targetEntry
          : targetEntry?.code || '';

      if (!targetCode.trim() || !/export\s+default\b/.test(targetCode)) {
        file = targetPath;
        line = 1;
        break;
      }
    }
  }

  // 2. Match explicit file path in the error message/stack (e.g. "SyntaxError: /components/Footer.js: Unexpected token (6:59)")
  if (!file) {
    const explicitFileMatch = combinedText.match(
      /(?:\/)?([a-zA-Z0-9_./-]+\.(?:js|jsx|ts|tsx|css))(?::(\d+)(?::(\d+))?)?/
    );
    if (explicitFileMatch) {
      const matchedPath = explicitFileMatch[1].startsWith('/')
        ? explicitFileMatch[1]
        : `/${explicitFileMatch[1]}`;

      if (availablePaths.includes(matchedPath)) {
        file = matchedPath;
        if (explicitFileMatch[2]) line = parseInt(explicitFileMatch[2], 10);
        if (explicitFileMatch[3]) column = parseInt(explicitFileMatch[3], 10);
      }
    }
  }

  // 3. Check React's "Check the render method of 'ComponentName'" hint
  if (!file) {
    const renderMethodMatch = combinedText.match(
      /Check the render method of ['"]([a-zA-Z0-9_]+)['"]/
    );
    if (renderMethodMatch) {
      const compName = renderMethodMatch[1];
      const matchedCompFile = availablePaths.find((p) =>
        new RegExp(`/${compName}\\.(js|jsx|ts|tsx)$`, 'i').test(p)
      );
      if (matchedCompFile) {
        file = matchedCompFile;
      }
    }
  }

  // 4. Fallback to error.path if no more specific file was found in the message
  if (!file && error.path) {
    file = error.path;
  }

  // 5. Fallback line & column patterns like "(6:59)" or "Line 6"
  if (!line || !column) {
    const parenMatch = combinedText.match(/\((\d+):(\d+)\)/);
    if (parenMatch) {
      if (!line) line = parseInt(parenMatch[1], 10);
      if (!column) column = parseInt(parenMatch[2], 10);
    } else if (!line) {
      const wordMatch = combinedText.match(/\bline\s+(\d+)\b/i);
      if (wordMatch) line = parseInt(wordMatch[1], 10);
    }
  }

  const normalizedFile = file
    ? file.startsWith('/')
      ? file
      : `/${file}`
    : '/App.js';

  return {
    file: normalizedFile,
    line: line || 1,
    column: column || 1,
    cleanedMessage: cleanedMsg,
  };
}

const SandpackErrorMonitor = ({ onErrorChange }) => {
  const { sandpack } = useSandpack();
  const { error, files } = sandpack;
  const { reportDebuggerError, setDebuggerErrors } = useAppContext();

  const filesRef = useRef(files);
  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  const lastReportedSignatureRef = useRef('');

  useEffect(() => {
    if (!error) {
      lastReportedSignatureRef.current = '';
      onErrorChange?.(false);
      setDebuggerErrors((prev) =>
        prev.length === 0 ? prev : prev.filter((e) => e.type !== 'COMPILATION ERROR')
      );
      return;
    }

    const msg = error.message || '';
    const isNetworkError =
      msg.includes('Failed to fetch') ||
      msg.includes('col.csbops.io') ||
      msg.includes('ERR_CONNECTION_TIMED_OUT') ||
      msg.includes('net::ERR');

    if (isNetworkError) {
      onErrorChange?.(false);
      return;
    }

    const debounceTimer = setTimeout(() => {
      const { file, line, column, cleanedMessage } = extractErrorLocation(
        error,
        filesRef.current
      );
      const signature = `${file}:${line}:${cleanedMessage}`;

      if (lastReportedSignatureRef.current === signature) return;
      lastReportedSignatureRef.current = signature;

      onErrorChange?.(true);

      reportDebuggerError({
        file,
        line,
        column,
        type: 'COMPILATION ERROR',
        message: cleanedMessage,
        stackTrace: error.stack || '',
        aiDiagnosis: `Detected issue in ${file} at line ${line}, column ${column}.`,
      });
    }, 1500);

    return () => clearTimeout(debounceTimer);
  }, [error, onErrorChange, reportDebuggerError, setDebuggerErrors]);

  return null;
};

export default SandpackErrorMonitor;