const API_URL = 'http://localhost:8000/api';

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

// Bill methods
export const getBills = async () => {
    const response = await authFetch('/bills');
    if (!response.ok) throw new Error('Failed to fetch bills');
    return response.json();
};

export const saveBill = async (billData: any) => {
    const response = await authFetch('/bills', {
        method: 'POST',
        body: JSON.stringify(billData),
    });
    if (!response.ok) throw new Error('Failed to save bill');
    return response.json();
};

export const deleteBill = async (id: string | number) => {
    const response = await authFetch(`/bills/${id}`, {
        method: 'DELETE',
    });
    if (!response.ok) throw new Error('Failed to delete bill');
    return true;
};

export const calculateTotal = (bills: any[]): number => {
    return bills.reduce((acc, bill) => acc + bill.total_amount, 0);
};
