// 搜索历史管理器
export interface SearchHistoryItem {
  query: string;
  timestamp: string;
  filters?: {
    type?: string;
    registrant?: string;
    startDate?: string;
    endDate?: string;
  };
}

export class SearchHistoryManager {
  private static readonly STORAGE_KEY = 'finance_search_history';
  private static readonly MAX_HISTORY = 10;

  // 获取搜索历史
  static getSearchHistory(): SearchHistoryItem[] {
    if (typeof window === 'undefined') return [];
    
    try {
      const history = localStorage.getItem(this.STORAGE_KEY);
      if (!history) return [];
      
      const parsed = JSON.parse(history) as SearchHistoryItem[];
      return parsed.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    } catch (error) {
      console.error('获取搜索历史失败:', error);
      return [];
    }
  }

  // 添加搜索历史
  static addSearchHistory(
    query: string, 
    filters?: {
      type?: string;
      registrant?: string;
      startDate?: string;
      endDate?: string;
    }
  ): void {
    if (typeof window === 'undefined') return;
    if (!query.trim()) return;

    try {
      const history = this.getSearchHistory();
      
      // 检查是否已存在相同的搜索
      const existingIndex = history.findIndex(item => 
        item.query === query.trim() && 
        JSON.stringify(item.filters) === JSON.stringify(filters)
      );
      
      const newItem: SearchHistoryItem = {
        query: query.trim(),
        timestamp: new Date().toISOString(),
        filters
      };

      if (existingIndex !== -1) {
        // 更新时间戳并移到最前面
        history.splice(existingIndex, 1);
        history.unshift(newItem);
      } else {
        // 添加新的搜索历史
        history.unshift(newItem);
      }

      // 限制历史记录数量
      const limitedHistory = history.slice(0, this.MAX_HISTORY);

      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(limitedHistory));
    } catch (error) {
      console.error('保存搜索历史失败:', error);
    }
  }

  // 删除搜索历史项
  static removeSearchHistory(query: string, filters?: any): void {
    if (typeof window === 'undefined') return;

    try {
      const history = this.getSearchHistory();
      const filteredHistory = history.filter(item => 
        !(item.query === query && JSON.stringify(item.filters) === JSON.stringify(filters))
      );

      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(filteredHistory));
    } catch (error) {
      console.error('删除搜索历史失败:', error);
    }
  }

  // 清空搜索历史
  static clearSearchHistory(): void {
    if (typeof window === 'undefined') return;

    try {
      localStorage.removeItem(this.STORAGE_KEY);
    } catch (error) {
      console.error('清空搜索历史失败:', error);
    }
  }

  // 获取搜索建议
  static getSearchSuggestions(query: string): string[] {
    if (!query.trim()) return [];

    const history = this.getSearchHistory();
    const suggestions = history
      .filter(item => item.query.toLowerCase().includes(query.toLowerCase()))
      .map(item => item.query)
      .slice(0, 5);

    return Array.from(new Set(suggestions)); // 去重
  }
}

// 快速筛选管理器
export interface QuickFilterItem {
  name: string;
  filters: {
    type?: string;
    registrant?: string;
    startDate?: string;
    endDate?: string;
    searchContent?: string;
  };
  timestamp: string;
}

export class QuickFilterManager {
  private static readonly STORAGE_KEY = 'finance_quick_filters';
  private static readonly MAX_FILTERS = 8;

  // 获取快速筛选
  static getQuickFilters(): QuickFilterItem[] {
    if (typeof window === 'undefined') return [];
    
    try {
      const filters = localStorage.getItem(this.STORAGE_KEY);
      if (!filters) return [];
      
      const parsed = JSON.parse(filters) as QuickFilterItem[];
      return parsed.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    } catch (error) {
      console.error('获取快速筛选失败:', error);
      return [];
    }
  }

  // 保存快速筛选
  static saveQuickFilter(
    name: string,
    filters: {
      type?: string;
      registrant?: string;
      startDate?: string;
      endDate?: string;
      searchContent?: string;
    }
  ): boolean {
    if (typeof window === 'undefined') return false;
    if (!name.trim()) return false;

    try {
      const quickFilters = this.getQuickFilters();
      
      // 检查是否已存在相同名称
      const existingIndex = quickFilters.findIndex(item => item.name === name.trim());
      
      const newFilter: QuickFilterItem = {
        name: name.trim(),
        filters,
        timestamp: new Date().toISOString()
      };

      if (existingIndex !== -1) {
        // 更新现有筛选
        quickFilters[existingIndex] = newFilter;
      } else {
        // 添加新的快速筛选
        quickFilters.unshift(newFilter);
      }

      // 限制筛选数量
      const limitedFilters = quickFilters.slice(0, this.MAX_FILTERS);

      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(limitedFilters));
      return true;
    } catch (error) {
      console.error('保存快速筛选失败:', error);
      return false;
    }
  }

  // 删除快速筛选
  static removeQuickFilter(name: string): void {
    if (typeof window === 'undefined') return;

    try {
      const quickFilters = this.getQuickFilters();
      const filteredFilters = quickFilters.filter(item => item.name !== name);

      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(filteredFilters));
    } catch (error) {
      console.error('删除快速筛选失败:', error);
    }
  }

  // 清空快速筛选
  static clearQuickFilters(): void {
    if (typeof window === 'undefined') return;

    try {
      localStorage.removeItem(this.STORAGE_KEY);
    } catch (error) {
      console.error('清空快速筛选失败:', error);
    }
  }
}

// 页面状态接口
export interface PageState {
  pagination: {
    page: number;
    limit: number;
  };
  filters: {
    type: string;
    registrant: string;
    startDate: string;
    endDate: string;
    searchContent: string;
    sortBy: string;
    sortOrder: string;
  };
  lastVisit: string;
}

// 页面状态保存管理器
export class PageStateManager {
  private static readonly STORAGE_KEY = 'finance_page_state';

  // 保存页面状态
  static savePageState(state: Partial<PageState>): void {
    if (typeof window === 'undefined') return;

    try {
      const pageState = {
        ...state,
        lastVisit: new Date().toISOString()
      };

      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(pageState));
    } catch (error) {
      console.error('保存页面状态失败:', error);
    }
  }

  // 获取页面状态
  static getPageState(): PageState | null {
    if (typeof window === 'undefined') return null;
    
    try {
      const state = localStorage.getItem(this.STORAGE_KEY);
      if (!state) return null;
      
      const parsed = JSON.parse(state) as PageState;
      
      // 检查状态是否过期（7天）
      const lastVisit = new Date(parsed.lastVisit);
      const now = new Date();
      const daysDiff = (now.getTime() - lastVisit.getTime()) / (1000 * 60 * 60 * 24);
      
      if (daysDiff > 7) {
        this.clearPageState();
        return null;
      }

      return parsed;
    } catch (error) {
      console.error('获取页面状态失败:', error);
      return null;
    }
  }

  // 清空页面状态
  static clearPageState(): void {
    if (typeof window === 'undefined') return;

    try {
      localStorage.removeItem(this.STORAGE_KEY);
    } catch (error) {
      console.error('清空页面状态失败:', error);
    }
  }
}