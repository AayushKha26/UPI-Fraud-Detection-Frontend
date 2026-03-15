// api.js

const API_BASE_URL = 'http://localhost:8080/api';

class ApiService {
    
    // USERS
    static async getUsers() {
        const res = await fetch(`${API_BASE_URL}/users`);
        return await res.json();
    }

    static async createUser(userData) {
        const res = await fetch(`${API_BASE_URL}/users`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(userData)
        });
        return await res.json();
    }

    static async updateUserStatus(userId, status) {
        const res = await fetch(`${API_BASE_URL}/users/${userId}/status?status=${status}`, {
            method: 'PATCH'
        });
        return await res.json();
    }

    // LOGIN
    static async simulateLogin(loginData) {
        const res = await fetch(`${API_BASE_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(loginData)
        });
        return await res.json();
    }

    // SUSPICIOUS ACTIVITY
    static async getUnresolvedActivities() {
        const res = await fetch(`${API_BASE_URL}/suspicious/unresolved`);
        return await res.json();
    }

    static async getHighRiskActivities(threshold = 60) {
        const res = await fetch(`${API_BASE_URL}/suspicious/high-risk?threshold=${threshold}`);
        return await res.json();
    }

    static async resolveActivity(activityId) {
        const res = await fetch(`${API_BASE_URL}/suspicious/${activityId}/resolve`, {
            method: 'PATCH'
        });
        return await res.json();
    }

    static async flagActivity(flagData) {
        const res = await fetch(`${API_BASE_URL}/suspicious/flag`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(flagData)
        });
        return await res.json();
    }

    static async getAllRiskScores() {
        const res = await fetch(`${API_BASE_URL}/suspicious/risk-scores/all`);
        return await res.json();
    }
}
