// Simple local database using localStorage

class EventEmitter {
  private events: { [key: string]: Function[] } = {};

  on(event: string, listener: Function) {
    if (!this.events[event]) {
      this.events[event] = [];
    }
    this.events[event].push(listener);
  }

  off(event: string, listener: Function) {
    if (!this.events[event]) return;
    this.events[event] = this.events[event].filter(l => l !== listener);
  }

  emit(event: string, ...args: any[]) {
    if (!this.events[event]) return;
    // Use setTimeout to prevent synchronous recursion during state updates
    this.events[event].forEach(listener => {
      setTimeout(() => listener(...args), 0);
    });
  }
}

class LocalDb extends EventEmitter {
  private storageKey = 'messenger_local_db';
  private cache: any = null;

  constructor() {
    super();
    if (!localStorage.getItem(this.storageKey)) {
      localStorage.setItem(this.storageKey, JSON.stringify({
        users: {},
        conversations: {},
        messages: {},
        notifications: {}
      }));
    }
  }

  private getData() {
    if (this.cache) return this.cache;
    try {
      this.cache = JSON.parse(localStorage.getItem(this.storageKey) || '{}');
    } catch (e) {
      this.cache = { users: {}, conversations: {}, messages: {}, notifications: {} };
    }
    return this.cache;
  }

  private setData(data: any) {
    this.cache = data;
    localStorage.setItem(this.storageKey, JSON.stringify(data));
    this.emit('change');
  }

  // Auth Mocks
  getCurrentUser() {
    const userId = localStorage.getItem('messenger_current_user_id');
    if (!userId) return null;
    const data = this.getData();
    return data.users[userId] || null;
  }

  login(username: string, gender: 'boy' | 'girl') {
    const data = this.getData();
    // Check if user exists by username
    let user = Object.values(data.users).find((u: any) => u.username === username) as any;
    
    if (!user) {
      const userId = 'user_' + Math.random().toString(36).substr(2, 9);
      user = {
        uid: userId,
        username,
        gender,
        avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`,
        createdAt: new Date().toISOString()
      };
      data.users[userId] = user;
      this.setData(data);
    }
    
    localStorage.setItem('messenger_current_user_id', user.uid);
    this.emit('authChange', user);
    return user;
  }

  logout() {
    localStorage.removeItem('messenger_current_user_id');
    this.emit('authChange', null);
  }

  // Firestore Mocks
  async getDoc(collection: string, id: string) {
    const data = this.getData();
    return data[collection]?.[id] || null;
  }

  async setDoc(collection: string, id: string, docData: any) {
    const data = this.getData();
    if (!data[collection]) data[collection] = {};
    data[collection][id] = { ...docData, id };
    this.setData(data);
  }

  async addDoc(collection: string, docData: any) {
    const id = Math.random().toString(36).substr(2, 9);
    await this.setDoc(collection, id, docData);
    return { id };
  }

  async updateDoc(collection: string, id: string, docData: any) {
    const data = this.getData();
    if (data[collection]?.[id]) {
      data[collection][id] = { ...data[collection][id], ...docData };
      this.setData(data);
    }
  }

  async batchUpdate(collection: string, updates: { id: string, data: any }[]) {
    const data = this.getData();
    let changed = false;
    updates.forEach(({ id, data: docData }) => {
      if (data[collection]?.[id]) {
        data[collection][id] = { ...data[collection][id], ...docData };
        changed = true;
      }
    });
    if (changed) {
      this.setData(data);
    }
  }

  onSnapshot(collectionName: string, callback: (data: any[]) => void, filters?: any) {
    const handler = () => {
      const data = this.getData();
      let items = Object.values(data[collectionName] || {}) as any[];
      
      if (filters) {
        if (filters.where) {
          items = items.filter(item => {
            return filters.where.every(([field, op, value]: any) => {
              if (op === '==') return item[field] === value;
              if (op === 'array-contains') return Array.isArray(item[field]) && item[field].includes(value);
              return true;
            });
          });
        }
        if (filters.orderBy) {
          const [field, direction] = filters.orderBy;
          items.sort((a, b) => {
            if (a[field] < b[field]) return direction === 'desc' ? 1 : -1;
            if (a[field] > b[field]) return direction === 'desc' ? -1 : 1;
            return 0;
          });
        }
      }
      callback(items);
    };

    this.on('change', handler);
    handler(); // Initial call
    return () => {
      this.off('change', handler);
    };
  }

  // Specific for this app
  async getConversations(userId: string) {
    const data = this.getData();
    return Object.values(data.conversations).filter((c: any) => c.participants.includes(userId));
  }

  async getMessages(conversationId: string) {
    const data = this.getData();
    return Object.values(data.messages)
      .filter((m: any) => m.conversationId === conversationId)
      .sort((a: any) => new Date(a.timestamp).getTime());
  }
}

export const localDb = new LocalDb();
