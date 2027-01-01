const routes = {
    VICTIM: { loginPath: '/victim/login', prefix: '/victim/', loginRoute: '/victim/login' },
    DOCTOR: { loginPath: '/doctor/login', prefix: '/doctor/', loginRoute: '/doctor/login' },
    ADMIN: { loginPath: '/admin/login', prefix: '/admin/', loginRoute: '/admin/login' }
};

export const shouldRedirectForExpiredSession = ({ status, token, path }) => (
    status === 401 &&
    Boolean(token) &&
    !path.startsWith('/auth/')
);

export const getSessionExpiryNavigation = (role, path) => {
    const normalizedRole = String(role || '').toUpperCase();
    const route = routes[normalizedRole] || Object.values(routes).find(({ prefix }) => path.startsWith(prefix));
    if (!route) return { loginPath: '/role', returnTo: null };

    const roleRoot = route.prefix.slice(0, -1);
    const isRolePath = path === roleRoot || path.startsWith(route.prefix);
    return {
        loginPath: route.loginPath,
        returnTo: isRolePath && path !== route.loginRoute ? path : null
    };
};

export const getSessionExpiryReturnPath = (role, path) => getSessionExpiryNavigation(role, path).returnTo;
