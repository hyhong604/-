const app = getApp();

Page({
  data: {
    // 用户信息
    userInfo: null,
    currentCity: '万州区',
    
    // 节庆日历数据
    festivals: [],
    currentFestival: null,
    
    // 实时客流数据
    trafficData: {
      congestion: 0,
      normal: 0,
      smooth: 0
    },
    
    // 热门景点
    hotSpots: [],
    
    // 方言语音导览
    dialectGuides: [],
    currentDialect: '万州话',
    
    // 拼团数据
    groupTours: [],
    
    // 轮播图
    banners: [],
    
    // 快捷功能
    quickActions: [
      { name: '实时路况', icon: '🚦', path: '/pages/traffic/traffic' },
      { name: 'AR体验', icon: '📱', path: '/pages/ar-museum/ar-museum' },
      { name: '文化科普', icon: '📚', path: '/pages/culture/culture' },
      { name: '攻略社区', icon: '👥', path: '/pages/community/community' }
    ]
  },

  onLoad: function(options) {
    console.log('首页加载完成');
    this.initPage();
  },

  onShow: function() {
    this.loadUserInfo();
    this.loadFestivals();
    this.loadTrafficData();
    this.loadHotSpots();
    this.loadDialectGuides();
    this.loadGroupTours();
    this.loadBanners();
  },

  onReady: function() {
    // 页面初次渲染完成时执行
  },

  onHide: function() {
    // 页面隐藏时执行
  },

  onUnload: function() {
    // 页面卸载时执行
  },

  // 城市切换回调
  onCityChanged: function(cityName) {
    this.setData({ currentCity: cityName });
    this.loadFestivals();
    this.loadHotSpots();
    this.loadDialectGuides();
  },

  // 初始化页面
  initPage() {
    this.setData({
      currentCity: app.globalData.currentCity || '万州区'
    });
  },

  // 加载用户信息
  loadUserInfo() {
    if (app.globalData.userInfo) {
      this.setData({ userInfo: app.globalData.userInfo });
    }
  },

  // 加载节庆日历
  loadFestivals() {
    wx.request({
      url: `${app.globalData.apiBaseUrl}/festivals`,
      method: 'GET',
      data: { city: this.data.currentCity },
      success: (res) => {
        if (res.data.success) {
          this.setData({ 
            festivals: res.data.festivals,
            currentFestival: res.data.currentFestival
          });
        }
      }
    });
  },

  // 加载实时客流数据
  loadTrafficData() {
    wx.request({
      url: `${app.globalData.apiBaseUrl}/traffic/status`,
      method: 'GET',
      data: { city: this.data.currentCity },
      success: (res) => {
        if (res.data.success) {
          this.setData({ trafficData: res.data.trafficData });
        }
      }
    });
  },

  // 加载热门景点
  loadHotSpots() {
    wx.request({
      url: `${app.globalData.apiBaseUrl}/spots/hot`,
      method: 'GET',
      data: { city: this.data.currentCity },
      success: (res) => {
        if (res.data.success) {
          this.setData({ hotSpots: res.data.hotSpots });
        }
      }
    });
  },

  // 加载方言语音导览
  loadDialectGuides() {
    wx.request({
      url: `${app.globalData.apiBaseUrl}/guides/dialect`,
      method: 'GET',
      data: { city: this.data.currentCity },
      success: (res) => {
        if (res.data.success) {
          this.setData({ dialectGuides: res.data.dialectGuides });
        }
      }
    });
  },

  // 加载拼团数据
  loadGroupTours() {
    wx.request({
      url: `${app.globalData.apiBaseUrl}/tours/group`,
      method: 'GET',
      data: { city: this.data.currentCity },
      success: (res) => {
        if (res.data.success) {
          this.setData({ groupTours: res.data.groupTours });
        }
      }
    });
  },

  // 加载轮播图
  loadBanners() {
    wx.request({
      url: `${app.globalData.apiBaseUrl}/banners`,
      method: 'GET',
      data: { city: this.data.currentCity },
      success: (res) => {
        if (res.data.success) {
          this.setData({ banners: res.data.banners });
        }
      }
    });
  },

  // 上报路况
  reportTraffic: function(e) {
    const status = e.currentTarget.dataset.status;
    const location = app.globalData.currentLocation;
    
    if (!location) {
      wx.showToast({ title: '请先获取位置信息', icon: 'none' });
      return;
    }

    wx.request({
      url: `${app.globalData.apiBaseUrl}/traffic/report`,
      method: 'POST',
      header: { 'Authorization': `Bearer ${wx.getStorageSync('token')}` },
      data: {
        status: status,
        latitude: location.latitude,
        longitude: location.longitude,
        city: this.data.currentCity,
        timestamp: Date.now()
      },
      success: (res) => {
        if (res.data.success) {
          wx.showToast({ title: '上报成功', icon: 'success' });
          app.updatePoints(5); // 奖励5积分
          this.loadTrafficData(); // 刷新数据
        } else {
          wx.showToast({ title: res.data.message, icon: 'none' });
        }
      }
    });
  },

  // 播放方言语音
  playDialect: function(e) {
    const guideId = e.currentTarget.dataset.id;
    const guide = this.data.dialectGuides.find(g => g.id === guideId);
    
    if (guide && guide.audioUrl) {
      const audioContext = wx.createInnerAudioContext();
      audioContext.src = guide.audioUrl;
      audioContext.play();
      
      wx.showToast({ title: `正在播放${guide.dialectName}`, icon: 'none' });
    }
  },

  // 加入拼团
  joinGroupTour: function(e) {
    const tourId = e.currentTarget.dataset.id;
    
    wx.navigateTo({
      url: `/pages/traffic/traffic?tourId=${tourId}`
    });
  },

  // 查看景点详情
  viewSpotDetail: function(e) {
    const spotId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/strategy/strategy?spotId=${spotId}`
    });
  },

  // 查看节庆详情
  viewFestivalDetail: function(e) {
    const festivalId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/culture/culture?festivalId=${festivalId}`
    });
  },

  // 快捷功能跳转
  navigateToQuickAction: function(e) {
    const path = e.currentTarget.dataset.path;
    wx.switchTab({
      url: path
    });
  },

  // 用户登录
  handleLogin: function() {
    app.login().then(() => {
      this.setData({ userInfo: app.globalData.userInfo });
      wx.showToast({ title: '登录成功', icon: 'success' });
    }).catch(err => {
      wx.showToast({ title: '登录失败', icon: 'none' });
    });
  },

  // 切换城市
  switchCity: function() {
    wx.showActionSheet({
      itemList: app.globalData.cities,
      success: (res) => {
        const cityName = app.globalData.cities[res.tapIndex];
        app.switchCity(cityName);
      }
    });
  }
});
