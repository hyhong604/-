const app = getApp();

Page({
  data: {
    strategies: [],
    filteredStrategies: [],
    filters: {
      days: '',
      theme: '',
      sortBy: 'hot'
    },
    filterOptions: {
      days: ['1天', '2天', '3天', '4天', '5天', '6天', '7天+'],
      themes: ['历史', '美食', '自然', '文化', '购物', '休闲', '摄影', '亲子']
    },
    userInfo: null,
    userPoints: 0,
    loading: false,
    hasMore: true,
    currentPage: 1,
    searchKeyword: '',
    selectedStrategy: null
  },

  onLoad: function(options) {
    console.log('攻略列表页加载完成');
    this.initPage();
    
    if (options.spotId) {
      this.loadSpotStrategies(options.spotId);
    } else {
      this.loadStrategies();
    }
  },

  onShow: function() {
    this.loadUserInfo();
    this.loadUserPoints();
  },

  onPullDownRefresh: function() {
    this.refreshData();
  },

  onReachBottom: function() {
    this.loadMoreStrategies();
  },

  initPage() {
    this.setData({
      userInfo: app.globalData.userInfo,
      userPoints: app.globalData.userPoints
    });
  },

  loadUserInfo() {
    if (app.globalData.userInfo) {
      this.setData({ userInfo: app.globalData.userInfo });
    }
  },

  loadUserPoints() {
    this.setData({ userPoints: app.globalData.userPoints });
  },

  loadStrategies() {
    this.setData({ loading: true });
    
    wx.request({
      url: `${app.globalData.apiBaseUrl}/strategies`,
      method: 'GET',
      data: {
        city: app.globalData.currentCity,
        page: this.data.currentPage,
        pageSize: 20,
        sortBy: this.data.filters.sortBy,
        ...this.data.filters
      },
      success: (res) => {
        if (res.data.success) {
          const newStrategies = res.data.strategies;
          
          if (this.data.currentPage === 1) {
            this.setData({ 
              strategies: newStrategies,
              filteredStrategies: newStrategies
            });
          } else {
            this.setData({ 
              strategies: [...this.data.strategies, ...newStrategies],
              filteredStrategies: [...this.data.filteredStrategies, ...newStrategies]
            });
          }
          
          this.setData({ 
            hasMore: newStrategies.length === 20,
            loading: false
          });
        }
      },
      fail: () => {
        this.setData({ loading: false });
        wx.showToast({ title: '加载失败', icon: 'none' });
      }
    });
  },

  loadSpotStrategies(spotId) {
    this.setData({ loading: true });
    
    wx.request({
      url: `${app.globalData.apiBaseUrl}/strategies/spot`,
      method: 'GET',
      data: { spotId },
      success: (res) => {
        if (res.data.success) {
          this.setData({ 
            strategies: res.data.strategies,
            filteredStrategies: res.data.strategies,
            loading: false
          });
        }
      }
    });
  },

  loadMoreStrategies() {
    if (this.data.loading || !this.data.hasMore) return;
    
    this.setData({ 
      currentPage: this.data.currentPage + 1 
    });
    this.loadStrategies();
  },

  refreshData() {
    this.setData({ 
      currentPage: 1,
      hasMore: true
    });
    this.loadStrategies();
    wx.stopPullDownRefresh();
  },

  searchStrategies() {
    if (!this.data.searchKeyword.trim()) {
      this.setData({ filteredStrategies: this.data.strategies });
      return;
    }
    
    const keyword = this.data.searchKeyword.toLowerCase();
    const filtered = this.data.strategies.filter(strategy => 
      strategy.title.toLowerCase().includes(keyword) ||
      strategy.description.toLowerCase().includes(keyword) ||
      strategy.tags.some(tag => tag.toLowerCase().includes(keyword))
    );
    
    this.setData({ filteredStrategies: filtered });
  },

  onSearchInput(e) {
    this.setData({ searchKeyword: e.detail.value });
  },

  onSearchConfirm() {
    this.searchStrategies();
  },

  selectDaysFilter(e) {
    const days = e.currentTarget.dataset.days;
    this.setData({ 
      'filters.days': this.data.filters.days === days ? '' : days 
    });
    this.applyFilters();
  },

  selectThemeFilter(e) {
    const theme = e.currentTarget.dataset.theme;
    this.setData({ 
      'filters.theme': this.data.filters.theme === theme ? '' : theme 
    });
    this.applyFilters();
  },

  selectSortBy(e) {
    const sortBy = e.currentTarget.dataset.sort;
    this.setData({ 'filters.sortBy': sortBy });
    this.applyFilters();
  },

  applyFilters() {
    let filtered = this.data.strategies;
    
    if (this.data.filters.days) {
      const days = parseInt(this.data.filters.days);
      filtered = filtered.filter(strategy => strategy.days === days);
    }
    
    if (this.data.filters.theme) {
      filtered = filtered.filter(strategy => 
        strategy.tags.includes(this.data.filters.theme)
      );
    }
    
    filtered.sort((a, b) => {
      switch (this.data.filters.sortBy) {
        case 'hot':
          return b.viewCount - a.viewCount;
        case 'new':
          return new Date(b.createTime) - new Date(a.createTime);
        case 'rating':
          return b.rating - a.rating;
        default:
          return 0;
      }
    });
    
    this.setData({ 
      filteredStrategies: filtered,
      currentPage: 1,
      hasMore: true
    });
    
    this.loadStrategies();
  },

  viewStrategyDetail(e) {
    const strategyId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/strategy/detail?id=${strategyId}`
    });
  },

  likeStrategy(e) {
    const strategyId = e.currentTarget.dataset.id;
    const token = wx.getStorageSync('token');
    
    if (!token) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      return;
    }
    
    wx.request({
      url: `${app.globalData.apiBaseUrl}/strategies/like`,
      method: 'POST',
      header: { 'Authorization': `Bearer ${token}` },
      data: { strategyId },
      success: (res) => {
        if (res.data.success) {
          wx.showToast({ title: '点赞成功', icon: 'success' });
          app.updatePoints(2);
          this.updateStrategyLikeStatus(strategyId, true);
        }
      }
    });
  },

  favoriteStrategy(e) {
    const strategyId = e.currentTarget.dataset.id;
    const token = wx.getStorageSync('token');
    
    if (!token) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      return;
    }
    
    wx.request({
      url: `${app.globalData.apiBaseUrl}/strategies/favorite`,
      method: 'POST',
      header: { 'Authorization': `Bearer ${token}` },
      data: { strategyId },
      success: (res) => {
        if (res.data.success) {
          wx.showToast({ title: '收藏成功', icon: 'success' });
          app.updatePoints(5);
          this.updateStrategyFavoriteStatus(strategyId, true);
        }
      }
    });
  },

  shareStrategy(e) {
    const strategyId = e.currentTarget.dataset.id;
    const strategy = this.data.strategies.find(s => s.id === strategyId);
    
    if (strategy) {
      wx.showShareMenu({
        withShareTicket: true,
        menus: ['shareAppMessage', 'shareTimeline']
      });
    }
  },

  updateStrategyLikeStatus(strategyId, liked) {
    const strategies = this.data.strategies.map(s => {
      if (s.id === strategyId) {
        return { ...s, liked, likeCount: liked ? s.likeCount + 1 : s.likeCount - 1 };
      }
      return s;
    });
    
    this.setData({ strategies });
    this.applyFilters();
  },

  updateStrategyFavoriteStatus(strategyId, favorited) {
    const strategies = this.data.strategies.map(s => {
      if (s.id === strategyId) {
        return { ...s, favorited, favoriteCount: favorited ? s.favoriteCount + 1 : s.favoriteCount - 1 };
      }
      return s;
    });
    
    this.setData({ strategies });
    this.applyFilters();
  },

  createStrategy() {
    const token = wx.getStorageSync('token');
    
    if (!token) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      return;
    }
    
    wx.navigateTo({
      url: '/pages/strategy/create'
    });
  },

  viewPointsMall() {
    wx.navigateTo({
      url: '/pages/points/mall'
    });
  },

  clearFilters() {
    this.setData({
      filters: {
        days: '',
        theme: '',
        sortBy: 'hot'
      },
      searchKeyword: ''
    });
    this.refreshData();
  }
});
