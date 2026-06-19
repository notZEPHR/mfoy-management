export type ApiErrorResponse = {
    message: string;
    code?: string;
    errors?: Record<string, string[]>;
    status?: number;
};

export class ApiError extends Error {
    status: number;
    data: ApiErrorResponse;

    constructor(message: string, status: number, data: ApiErrorResponse) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.data = data;
    }
}

export type NetworkError = {
    type: 'NETWORK_ERROR';
    message: string;
};

export type AppError = ApiError | NetworkError;