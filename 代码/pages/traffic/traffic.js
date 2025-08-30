const app = getApp();

Page({
  data: {
    latitude: 30.8080,
    longitude: 108.4080,
    markers: [],
    trafficStatus: 'normal',
    congestionLevel: 0,
    groupTours: [],
    reportModalVisible: false,
    reportStatus: 'normal',
    heatmapVisible: true,
    userLocation: null
  },

  onLoad: function(options) {
    console.log('出行服务页加载完成');
    this.initPage();
  },

  onShow: function() {
    this.loadUserLocation();
    this.loadTrafficData();
    this.loadGroupTours();
  },

  onReady: function() {
    this.initMap();
  },

  initPage() {
    this.setData({
      latitude: app.globalData.currentLocation?.latitude || 30.8080,
      longitude: app.globalData.currentLocation?.longitude || 108.4080
    });
  },

  initMap() {
    this.mapCtx = wx.createMapContext('trafficMap');
    this.loadHeatmapData();
  },

  loadUserLocation() {
    wx.getLocation({
      type: 'gcj02',
      success: (res) => {
        this.setData({
          userLocation: {
            latitude: res.latitude,
            longitude: res.longitude
          },
          latitude: res.latitude,
          longitude: res.longitude
        });
      }
    });
  },

  loadTrafficData() {
    wx.request({
      url: `${app.globalData.apiBaseUrl}/traffic/realtime`,
      method: 'GET',
      data: { 
        city: app.globalData.currentCity,
        latitude: this.data.latitude,
        longitude: this.data.longitude
      },
      success: (res) => {
        if (res.data.success) {
          const data = res.data.data;
          this.setData({
            trafficStatus: data.status,
            congestionLevel: data.congestionLevel,
            markers: data.markers || []
          });
        }
      }
    });
  },

  loadHeatmapData() {
    wx.request({
      url: `${app.globalData.apiBaseUrl}/traffic/heatmap`,
      method: 'GET',
      data: { city: app.globalData.currentCity },
      success: (res) => {
        if (res.data.success) {
          this.updateHeatmap(res.data.heatmapData);
        }
      }
    });
  },

  updateHeatmap(heatmapData) {
    if (!this.data.heatmapVisible) return;
    
    const markers = heatmapData.map((point, index) => ({
      id: index,
      latitude: point.latitude,
      longitude: point.longitude,
      iconPath: this.getHeatmapIcon(point.level),
      width: 20,
      height: 20
    }));
    
    this.setData({ markers });
  },

  getHeatmapIcon(level) {
    if (level >= 80) return '/images/heatmap-red.png';
    if (level >= 50) return '/images/heatmap-yellow.png';
    return '/images/heatmap-green.png';
  },

  loadGroupTours() {
    wx.request({
      url: `${app.globalData.apiBaseUrl}/tours/available`,
      method: 'GET',
      data: { city: app.globalData.currentCity },
      success: (res) => {
        if (res.data.success) {
          this.setData({ groupTours: res.data.tours });
        }
      }
    });
  },

  showReportModal() {
    this.setData({ reportModalVisible: true });
  },

  hideReportModal() {
    this.setData({ reportModalVisible: false });
  },

  selectReportStatus(e) {
    const status = e.currentTarget.dataset.status;
    this.setData({ reportStatus: status });
  },

  submitTrafficReport() {
    if (!this.data.userLocation) {
      wx.showToast({ title: '请先获取位置信息', icon: 'none' });
      return;
    }

    wx.request({
      url: `${app.globalData.apiBaseUrl}/traffic/report`,
      method: 'POST',
      header: { 'Authorization': `Bearer ${wx.getStorageSync('token')}` },
      data: {
        status: this.data.reportStatus,
        latitude: this.data.userLocation.latitude,
        longitude: this.data.userLocation.longitude,
        city: app.globalData.currentCity,
        timestamp: Date.now()
      },
      success: (res) => {
        if (res.data.success) {
          wx.showToast({ title: '上报成功', icon: 'success' });
          app.updatePoints(5);
          this.hideReportModal();
          this.loadTrafficData();
        } else {
          wx.showToast({ title: res.data.message, icon: 'none' });
        }
      }
    });
  },

  joinGroupTour(e) {
    const tourId = e.currentTarget.dataset.id;
    
    wx.showModal({
      title: '确认加入',
      content: '确定要加入这个拼团吗？',
      success: (res) => {
        if (res.confirm) {
          this.confirmJoinTour(tourId);
        }
      }
    });
  },

  confirmJoinTour(tourId) {
    wx.request({
      url: `${app.globalData.apiBaseUrl}/tours/join`,
      method: 'POST',
      header: { 'Authorization': `Bearer ${wx.getStorageSync('token')}` },
      data: { tourId },
      success: (res) => {
        if (res.data.success) {
          wx.showToast({ title: '加入成功', icon: 'success' });
          this.loadGroupTours();
        } else {
          wx.showToast({ title: res.data.message, icon: 'none' });
        }
      }
    });
  },

  toggleHeatmap() {
    this.setData({ 
      heatmapVisible: !this.data.heatmapVisible 
    });
    
    if (this.data.heatmapVisible) {
      this.loadHeatmapData();
    } else {
      this.setData({ markers: [] });
    }
  },

  refreshData() {
    this.loadTrafficData();
    this.loadGroupTours();
    wx.showToast({ title: '刷新成功', icon: 'success' });
  }
});
