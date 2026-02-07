// API utility for backend calls
// In Vercel monorepo, backend is at /api, so we use relative paths (empty base)
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '';

interface ApiResponse<T = any> {
    success: boolean;
    data?: T;
    error?: string;
    details?: string;
    ai_feedback?: string;
    ai_advice?: string;
    advice?: string;
    daily_totals?: {
        calories: number;
        protein: number;
    };
}

/**
 * Make an authenticated API call to the backend
 */
export async function apiCall<T = any>(
    endpoint: string,
    options: RequestInit = {},
    token?: string
): Promise<ApiResponse<T>> {
    try {
        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
        };

        // Merge in any headers from options
        if (options.headers) {
            const optionHeaders = new Headers(options.headers);
            optionHeaders.forEach((value, key) => {
                headers[key] = value;
            });
        }

        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers,
        });

        const data = await response.json();

        if (!response.ok) {
            return {
                success: false,
                error: data.error || 'Request failed',
                details: data.details,
            };
        }

        return {
            success: true,
            ...data,
        };
    } catch (error) {
        console.error('API call failed:', error);
        return {
            success: false,
            error: 'Network error. Please check your connection.',
            details: error instanceof Error ? error.message : String(error),
        };
    }
}

/**
 * Helper for GET requests
 */
export async function apiGet<T = any>(endpoint: string, token?: string): Promise<ApiResponse<T>> {
    return apiCall<T>(endpoint, { method: 'GET' }, token);
}

/**
 * Helper for POST requests
 */
export async function apiPost<T = any>(
    endpoint: string,
    body: any,
    token?: string
): Promise<ApiResponse<T>> {
    return apiCall<T>(
        endpoint,
        {
            method: 'POST',
            body: JSON.stringify(body),
        },
        token
    );
}

/**
 * Helper for PUT requests
 */
export async function apiPut<T = any>(
    endpoint: string,
    body: any,
    token?: string
): Promise<ApiResponse<T>> {
    return apiCall<T>(
        endpoint,
        {
            method: 'PUT',
            body: JSON.stringify(body),
        },
        token
    );
}
