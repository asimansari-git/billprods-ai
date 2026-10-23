import { ChatSession, ChatSessionMessage } from '../types';

const API_URL = import.meta.env.VITE_API_URL;

export const getAuthToken = () => localStorage.getItem('billprod_token');
export const setAuthToken = (token: string) => localStorage.setItem('billprod_token', token);
export const removeAuthToken = () => localStorage.removeItem('billprod_token');

export const authFetch = async (endpoint: string, options: RequestInit = {}) => {
    const token = getAuthToken();
    const headers = new Headers(options.headers || {});

    if (token) {
        headers.set('Authorization', `Bearer ${token}`);
    }
    if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers,
    });

    if (response.status === 401) {
        removeAuthToken();
        window.location.reload(); // Quick way to reset state to login
    }

    return response;
};

export const getBills = async (cursor?: number, limit: number = 20): Promise<{ bills: any[], nextCursor: number | null }> => {
    let url = '/bills';
    const params = new URLSearchParams();
    if (cursor !== undefined) params.append('cursor', cursor.toString());
    if (limit !== undefined) params.append('limit', limit.toString());

    if (params.toString()) {
        url += `?${params.toString()}`;
    }

    const response = await authFetch(url);
    if (!response.ok) throw new Error('Failed to fetch bills');
    const data = await response.json();

    const hasMore = data.length === limit;
    const nextCursor = hasMore ? data[data.length - 1].id : null;

    return {
        bills: data.map((bill: any) => ({
            id: bill.id,
            merchantName: bill.merchant_name,
            date: bill.date,
            totalAmount: bill.total_amount,
            currency: bill.currency,
            category: bill.category,
            description: bill.description,
            originalImage: bill.image_data,
            productCount: bill.product_count,
            decimals: bill.decimals || 0,
            mimeType: bill.mime_type
        })),
        nextCursor
    };
};

export const exportAllBills = async () => {
    const response = await authFetch('/bills/export');
    if (!response.ok) throw new Error('Failed to export bills');
    const data = await response.json();
    return data.map((bill: any) => ({
        id: bill.id,
        merchantName: bill.merchant_name,
        date: bill.date,
        totalAmount: bill.total_amount,
        currency: bill.currency,
        category: bill.category,
        description: bill.description,
        originalImage: bill.image_data,
        products: bill.products || [],
        decimals: bill.decimals || 0,
        mimeType: bill.mime_type
    }));
};

export const exportBillsCSV = async (): Promise<void> => {
    const response = await authFetch('/bills/export/csv');
    if (!response.ok) throw new Error('Failed to export bills as CSV');
    
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `billprods_export_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(link);
};

export const importBackup = async (bills: any[]) => {
    const payload = bills.map(bill => ({
        original_id: bill.id || null,
        merchant_name: bill.merchantName,
        date: bill.date,
        total_amount: bill.totalAmount,
        currency: bill.currency,
        category: bill.category,
        description: bill.description,
        image_data: bill.originalImage,
        products: (bill.products || []).map((p: any) => ({
            name: p.name,
            code: p.code,
            price: p.price,
            quantity: p.quantity,
            decimals: p.decimals || 0,
            category_id: p.categoryId || null
        })),
        decimals: bill.decimals || 0,
        mime_type: bill.mimeType
    }));

    const response = await authFetch('/bills/import', {
        method: 'POST',
        body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error('Failed to import bills');
    return response.json();
};

export const saveBill = async (billData: any) => {
    const payload = {
        merchant_name: billData.merchantName,
        date: billData.date,
        total_amount: billData.totalAmount,
        currency: billData.currency,
        category: billData.category,
        description: billData.description,
        image_data: billData.originalImage,
        products: billData.products || [],
        decimals: billData.decimals || 0,
        mime_type: billData.mimeType
    };

    const response = await authFetch('/bills', {
        method: 'POST',
        body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error('Failed to save bill');

    // map the returned bill back to camelCase
    const bill = await response.json();
    return {
        id: bill.id,
        merchantName: bill.merchant_name,
        date: bill.date,
        totalAmount: bill.total_amount,
        currency: bill.currency,
        category: bill.category,
        description: bill.description,
        originalImage: bill.image_data,
        products: bill.products || [],
        decimals: bill.decimals || 0,
        mimeType: bill.mime_type
    };
};

export const deleteBill = async (id: string | number) => {
    const response = await authFetch(`/bills/${id}`, {
        method: 'DELETE',
    });
    if (!response.ok) throw new Error('Failed to delete bill');
    return true;
};

export const updateProduct = async (id: number, data: any): Promise<any> => {
    const response = await authFetch(`/products/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Failed to update product');
    return await response.json();
};

export const getNotifications = async (): Promise<any[]> => {
    const response = await authFetch('/notifications/');
    if (!response.ok) throw new Error('Failed to fetch notifications');
    return await response.json();
}

export const markNotificationsRead = async (): Promise<any> => {
    const response = await authFetch('/notifications/read', {
        method: 'PUT'
    });
    if (!response.ok) throw new Error('Failed to update notifications');
    return await response.json();
}

export const getStats = async () => {
    const response = await authFetch('/bills/stats/summary');
    if (!response.ok) throw new Error('Failed to fetch stats');
    return response.json();
};

export const getDashboardData = async () => {
    const response = await authFetch('/bills/dashboard');
    if (!response.ok) throw new Error('Failed to fetch dashboard data');
    const data = await response.json();
    return {
        recent_bills: data.recent_bills.map((bill: any) => ({
            id: bill.id,
            merchantName: bill.merchant_name,
            date: bill.date,
            totalAmount: bill.total_amount,
            currency: bill.currency,
            category: bill.category,
            description: bill.description,
            originalImage: bill.image_data,
            productCount: bill.product_count,
            decimals: bill.decimals || 0,
            mimeType: bill.mime_type
        })),
        recent_products: data.recent_products
    };
};

export const getProducts = async (cursor?: number, limit: number = 20): Promise<{ products: any[], nextCursor: number | null }> => {
    let url = '/products';
    const params = new URLSearchParams();
    if (cursor !== undefined) params.append('cursor', cursor.toString());
    if (limit !== undefined) params.append('limit', limit.toString());

    if (params.toString()) {
        url += `?${params.toString()}`;
    }

    const response = await authFetch(url);
    if (!response.ok) throw new Error('Failed to fetch products');
    const data = await response.json();

    // The backend returns a list of products. If the length is equal to limit, potentially more exist.
    const hasMore = data.length === limit;
    const nextCursor = hasMore ? data[data.length - 1].id : null;

    return {
        products: data.map((prod: any) => ({
            id: prod.id,
            name: prod.name,
            code: prod.code,
            totalQuantity: prod.total_quantity,
            categoryId: prod.category_id,
            history: (prod.history || []).map((h: any) => ({
                id: h.id,
                billId: h.bill_id,
                date: h.date,
                price: h.price,
                quantity: h.quantity,
                decimals: h.decimals || 0,
                merchantName: h.merchant_name || h.merchantName || undefined
            }))
        })),
        nextCursor
    };
};

// AI methods
export const batchScanBills = async (files: { filename: string, image_data: string, mime_type: string }[]): Promise<any> => {
    const response = await authFetch('/ai/batch-scan-bills', {
        method: 'POST',
        body: JSON.stringify({ files }),
    });

    if (!response.ok) {
        let errorMsg = 'Failed to process bills batch';
        try {
            const errData = await response.json();
            if (errData.detail) errorMsg = errData.detail;
        } catch (e) { }
        throw new Error(errorMsg);
    }

    return await response.json();
};

export const verifyEmail = async (token: string) => {
    return authFetch('/auth/verify', {
        method: 'POST',
        body: JSON.stringify({ token })
    });
};

export const resendVerification = async (email: string) => {
    return authFetch('/auth/resend-verification', {
        method: 'POST',
        body: JSON.stringify({ email })
    });
};

export const forgotPassword = async (email: string) => {
    return authFetch('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email })
    });
};

export const resetPassword = async (token: string, new_password: string) => {
    return authFetch('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, new_password })
    });
};

export const changePassword = async (old_password: string, new_password: string) => {
    return authFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ old_password, new_password })
    });
};

export const getMe = async (): Promise<any> => { // Assuming 'User' type is not defined here, using 'any'
    const response = await authFetch('/auth/me');
    if (!response.ok) throw new Error('Failed to fetch user data');
    return response.json();
};

export const getChatSessions = async (): Promise<ChatSession[]> => {
    const response = await authFetch('/ai/chat/sessions');
    if (!response.ok) throw new Error('Failed to fetch chat sessions');
    return response.json();
};

export const getChatSessionMessages = async (sessionId: number): Promise<{ session_id: number; messages: ChatSessionMessage[] }> => {
    const response = await authFetch(`/ai/chat/sessions/${sessionId}/messages`);
    if (!response.ok) throw new Error('Failed to fetch chat session messages');
    return response.json();
};

export const deleteChatSession = async (sessionId: number): Promise<{ status: string; session_id: number }> => {
    const response = await authFetch(`/ai/chat/sessions/${sessionId}`, {
        method: 'DELETE',
    });
    if (!response.ok) throw new Error('Failed to delete chat session');
    return response.json();
};

export const chatWithAI = async (message: string, sessionId?: number): Promise<{ response: string; session_id: number }> => {
    const response = await authFetch('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
            message,
            session_id: sessionId ?? null
        })
    });
    if (response.status === 402) {
        throw new Error("You are out of AI credits. Please buy more to continue.");
    } else if (!response.ok) {
        let errorMsg = 'Failed to chat with AI';
        try {
            const errData = await response.json();
            if (errData.detail) errorMsg = errData.detail;
        } catch (e) {}
        throw new Error(errorMsg);
    }
    const data = await response.json();
    return data;
};

// Category methods
export const getCategories = async (): Promise<any[]> => {
    const response = await authFetch('/categories/');
    if (!response.ok) throw new Error('Failed to fetch categories');
    return response.json();
};

export const createCategory = async (data: { name: string, color: string, keywords: string[] }): Promise<any> => {
    const response = await authFetch('/categories/', {
        method: 'POST',
        body: JSON.stringify(data)
    });
    if (!response.ok) throw new Error('Failed to create category');
    return response.json();
};

export const updateCategory = async (id: number, data: { name?: string, color?: string }): Promise<any> => {
    const response = await authFetch(`/categories/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data)
    });
    if (!response.ok) throw new Error('Failed to update category');
    return response.json();
};

export const deleteCategory = async (id: number): Promise<any> => {
    const response = await authFetch(`/categories/${id}`, { method: 'DELETE' });
    if (!response.ok) throw new Error('Failed to delete category');
    return response.json();
};

export const addCategoryKeyword = async (categoryId: number, keyword: string): Promise<any> => {
    const response = await authFetch(`/categories/${categoryId}/keywords`, {
        method: 'POST',
        body: JSON.stringify({ keyword })
    });
    if (!response.ok) throw new Error('Failed to add keyword');
    return response.json();
};

export const deleteCategoryKeyword = async (keywordId: number): Promise<any> => {
    const response = await authFetch(`/categories/keywords/${keywordId}`, { method: 'DELETE' });
    if (!response.ok) throw new Error('Failed to delete keyword');
    return response.json();
};
