// Opens /note/:id or /create as a modal over the current page.
export const getModalState = (location, extra = {}) => ({
  ...extra,
  backgroundLocation: location.state?.backgroundLocation || location,
});

// Where to go when a modal route closes.
export const getModalCloseTarget = (location, fallback = "/") => {
  const bg = location.state?.backgroundLocation;
  if (bg) {
    return {
      to: { pathname: bg.pathname, search: bg.search || "", hash: bg.hash || "" },
      options: { state: bg.state ?? null },
    };
  }
  return { to: location.state?.returnTo || fallback, options: undefined };
};
