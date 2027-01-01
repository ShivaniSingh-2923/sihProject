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
    const currentPath = typeof path === 'string' ? path : '';
    const route = routes[normalizedRole] || Object.values(routes).find(({ prefix }) => currentPath.startsWith(prefix));
    if (!route) return { loginPath: '/role', returnTo: null };

    const roleRoot = route.prefix.slice(0, -1);
    const isRolePath = currentPath === roleRoot || currentPath.startsWith(route.prefix);
    return {
        loginPath: route.loginPath,
        returnTo: isRolePath && currentPath !== route.loginRoute ? currentPath : null
    };
};

export const getSessionExpiryReturnPath = (role, path) => getSessionExpiryNavigation(role, path).returnTo;
