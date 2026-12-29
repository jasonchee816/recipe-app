export const authMock = {
    signIn: jest.fn().mockResolvedValue(undefined),
    signUp: jest.fn().mockResolvedValue(undefined),
    notice: undefined,
};

export const useAuth = () => authMock;
