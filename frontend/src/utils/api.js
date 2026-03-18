export const unwrapApiResponse = (payload) => {
    if (!payload) {
        return payload;
    }

    if (typeof payload === 'object' && !Array.isArray(payload) && Object.prototype.hasOwnProperty.call(payload, 'data')) {
        return payload.data;
    }

    return payload;
};
