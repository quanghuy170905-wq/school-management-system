import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

let activePopGuard = null;
// Install before BrowserRouter subscribes; activate only while T-04 is mounted.
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', (event) => activePopGuard?.(event), true);
}

export function useAttendanceLeaveGuard({ dirtyRef, savingRef, discardRef, onLogout }) {
  const location = useLocation();
  const currentIndex = useRef(window.history.state?.idx);
  const [pendingAction, setPendingAction] = useState(null);

  useEffect(() => {
    currentIndex.current = window.history.state?.idx;
  }, [location.key]);

  const requestLeave = useCallback((action) => {
    if (savingRef.current) return;
    if (dirtyRef.current) setPendingAction(() => action);
    else action();
  }, [dirtyRef, savingRef]);

  useEffect(() => {
    let restoringHistory = false;
    let afterRestore = null;
    const beforeUnload = (event) => {
      if (!dirtyRef.current && !savingRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    const beforeLogout = (event) => {
      if (!dirtyRef.current && !savingRef.current) return;
      event.preventDefault();
      requestLeave(onLogout);
    };
    const beforeClick = (event) => {
      if (!dirtyRef.current && !savingRef.current) return;
      if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
          event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target : null;
      const link = target?.closest('a[href]');
      const button = target?.closest('aside button');
      const isLogout = button && [...button.querySelectorAll('.material-symbols-outlined')]
        .some((icon) => icon.textContent.trim() === 'logout');
      if (link) {
        const url = new URL(link.href);
        if (link.download || (link.target && link.target !== '_self') ||
            url.origin !== window.location.origin) return;
      } else if (!isLogout) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      requestLeave(() => (isLogout ? button : link).click());
    };
    const beforePop = (event) => {
      if (restoringHistory) {
        event.stopImmediatePropagation();
        restoringHistory = false;
        const resume = afterRestore;
        afterRestore = null;
        resume?.();
        return;
      }
      const nextIndex = event.state?.idx;
      if (!dirtyRef.current && !savingRef.current) {
        currentIndex.current = nextIndex;
        return;
      }
      const delta = currentIndex.current - nextIndex;
      if (!Number.isInteger(delta) || delta === 0) return;
      event.stopImmediatePropagation();
      restoringHistory = true;
      window.history.go(delta);
      requestLeave(() => {
        const resume = () => window.history.go(-delta);
        if (restoringHistory) afterRestore = resume;
        else resume();
      });
    };
    window.addEventListener('beforeunload', beforeUnload);
    window.addEventListener('academic:before-logout', beforeLogout);
    document.addEventListener('click', beforeClick, true);
    activePopGuard = beforePop;
    return () => {
      window.removeEventListener('beforeunload', beforeUnload);
      window.removeEventListener('academic:before-logout', beforeLogout);
      document.removeEventListener('click', beforeClick, true);
      if (activePopGuard === beforePop) activePopGuard = null;
    };
  }, [dirtyRef, savingRef, onLogout, requestLeave]);

  function discardAndContinue() {
    if (savingRef.current) return;
    discardRef.current?.();
    const action = pendingAction;
    setPendingAction(null);
    action?.();
  }

  return {
    isModalOpen: Boolean(pendingAction),
    requestLeave,
    discardAndContinue,
    continueEditing: () => setPendingAction(null),
  };
}
