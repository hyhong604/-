const app = getApp();

Page({
  data: {
    arTemplates: [],
    userCollections: [],
    scanResult: null,
    arContent: null,
    blindBoxTasks: [],
    coupons: [],
    isScanning: false,
    isARActive: false,
    cultureTags: ['历史', '民俗', '美食', '建筑', '艺术', '自然']
  },

  onLoad: function(options) {
    console.log('AR体验页加载完成');
    this.initPage();
  },

  onShow: function() {
    this.loadARTemplates();
    this.loadUserCollections();
    this.loadBlindBoxTasks();
    this.loadCoupons();
  },

  initPage() {
    this.checkARSupport();
  },

  checkARSupport() {
    const systemInfo = wx.getSystemInfoSync();
    console.log('系统信息:', systemInfo);
  },

  loadARTemplates() {
    wx.request({
      url: `${app.globalData.apiBaseUrl}/ar/templates`,
      method: 'GET',
      data: { city: app.globalData.currentCity },
      success: (res) => {
        if (res.data.success) {
          this.setData({ arTemplates: res.data.templates });
        }
      }
    });
  },

  loadUserCollections() {
    const token = wx.getStorageSync('token');
    if (!token) return;

    wx.request({
      url: `${app.globalData.apiBaseUrl}/ar/collections`,
      method: 'GET',
      header: { 'Authorization': `Bearer ${token}` },
      success: (res) => {
        if (res.data.success) {
          this.setData({ userCollections: res.data.collections });
        }
      }
    });
  },

  loadBlindBoxTasks() {
    wx.request({
      url: `${app.globalData.apiBaseUrl}/ar/blindbox-tasks`,
      method: 'GET',
      data: { city: app.globalData.currentCity },
      success: (res) => {
        if (res.data.success) {
          this.setData({ blindBoxTasks: res.data.tasks });
        }
      }
    });
  },

  loadCoupons() {
    const token = wx.getStorageSync('token');
    if (!token) return;

    wx.request({
      url: `${app.globalData.apiBaseUrl}/ar/coupons`,
      method: 'GET',
      header: { 'Authorization': `Bearer ${token}` },
      success: (res) => {
        if (res.data.success) {
          this.setData({ coupons: res.data.coupons });
        }
      }
    });
  },

  scanQRCode() {
    this.setData({ isScanning: true });
    
    wx.scanCode({
      success: (res) => {
        console.log('扫码结果:', res);
        this.handleScanResult(res.result);
      },
      fail: (err) => {
        console.log('扫码失败:', err);
        wx.showToast({ title: '扫码失败', icon: 'none' });
      },
      complete: () => {
        this.setData({ isScanning: false });
      }
    });
  },

  handleScanResult(result) {
    try {
      const scanData = JSON.parse(result);
      this.setData({ scanResult: scanData });
      this.loadARContent(scanData);
    } catch (e) {
      this.handlePlainTextScan(result);
    }
  },

  handlePlainTextScan(text) {
    if (text.startsWith('SPOT_')) {
      const spotId = text.replace('SPOT_', '');
      this.loadSpotARContent(spotId);
    } else {
      wx.showToast({ title: '无效的二维码', icon: 'none' });
    }
  },

  loadARContent(scanData) {
    wx.request({
      url: `${app.globalData.apiBaseUrl}/ar/content`,
      method: 'POST',
      data: scanData,
      success: (res) => {
        if (res.data.success) {
          this.setData({ arContent: res.data.content });
          this.showARContent();
        } else {
          wx.showToast({ title: res.data.message, icon: 'none' });
        }
      }
    });
  },

  loadSpotARContent(spotId) {
    wx.request({
      url: `${app.globalData.apiBaseUrl}/ar/spot-content`,
      method: 'GET',
      data: { spotId, city: app.globalData.currentCity },
      success: (res) => {
        if (res.data.success) {
          this.setData({ arContent: res.data.content });
          this.showARContent();
        }
      }
    });
  },

  showARContent() {
    if (!this.data.arContent) return;
    
    const content = this.data.arContent;
    
    if (content.type === 'story') {
      this.showStoryModal(content);
    } else if (content.type === 'blindbox') {
      this.showBlindBoxModal(content);
    } else if (content.type === 'coupon') {
      this.showCouponModal(content);
    }
  },

  showStoryModal(content) {
    wx.showModal({
      title: content.title,
      content: content.description,
      confirmText: '收藏',
      cancelText: '关闭',
      success: (res) => {
        if (res.confirm) {
          this.addToCollection(content);
        }
      }
    });
  },

  showBlindBoxModal(content) {
    wx.showModal({
      title: '🎁 盲盒任务',
      content: content.description,
      confirmText: '开始任务',
      cancelText: '稍后',
      success: (res) => {
        if (res.confirm) {
          this.startBlindBoxTask(content);
        }
      }
    });
  },

  showCouponModal(content) {
    wx.showModal({
      title: '🎫 获得优惠券',
      content: `${content.title}\n${content.description}\n有效期：${content.expireDate}`,
      confirmText: '立即使用',
      cancelText: '收藏',
      success: (res) => {
        if (res.confirm) {
          this.useCoupon(content);
        } else {
          this.addToCollection(content);
        }
      }
    });
  },

  addToCollection(content) {
    const token = wx.getStorageSync('token');
    if (!token) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      return;
    }

    wx.request({
      url: `${app.globalData.apiBaseUrl}/ar/collections/add`,
      method: 'POST',
      header: { 'Authorization': `Bearer ${token}` },
      data: content,
      success: (res) => {
        if (res.data.success) {
          wx.showToast({ title: '收藏成功', icon: 'success' });
          app.updatePoints(10);
          this.loadUserCollections();
        }
      }
    });
  },

  startBlindBoxTask(content) {
    wx.navigateTo({
      url: `/pages/ar-museum/task?taskId=${content.id}`
    });
  },

  useCoupon(content) {
    const token = wx.getStorageSync('token');
    if (!token) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      return;
    }

    wx.request({
      url: `${app.globalData.apiBaseUrl}/ar/coupons/use`,
      method: 'POST',
      header: { 'Authorization': `Bearer ${token}` },
      data: { couponId: content.id },
      success: (res) => {
        if (res.data.success) {
          wx.showToast({ title: '使用成功', icon: 'success' });
          this.loadCoupons();
        }
      }
    });
  },

  selectTemplate(e) {
    const templateId = e.currentTarget.dataset.id;
    const template = this.data.arTemplates.find(t => t.id === templateId);
    
    if (template) {
      this.startARExperience(template);
    }
  },

  startARExperience(template) {
    wx.showModal({
      title: template.name,
      content: `模板类型：${template.type}\n描述：${template.description}\n使用说明：${template.instructions}`,
      confirmText: '开始体验',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          this.setData({ isARActive: true });
          this.simulateARExperience(template);
        }
      }
    });
  },

  simulateARExperience(template) {
    wx.showLoading({ title: '加载AR内容...' });
    
    setTimeout(() => {
      wx.hideLoading();
      
      wx.showModal({
        title: 'AR体验',
        content: `您正在体验：${template.name}\n\n这是一个模拟的AR体验，在实际应用中会显示真实的AR内容。`,
        showCancel: false,
        confirmText: '完成'
      });
      
      this.setData({ isARActive: false });
    }, 2000);
  },

  uploadCustomContent() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image', 'video'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath;
        this.uploadToServer(tempFilePath);
      }
    });
  },

  uploadToServer(filePath) {
    wx.showLoading({ title: '上传中...' });
    
    wx.uploadFile({
      url: `${app.globalData.apiBaseUrl}/ar/upload`,
      filePath: filePath,
      name: 'file',
      header: { 'Authorization': `Bearer ${wx.getStorageSync('token')}` },
      success: (res) => {
        wx.hideLoading();
        const data = JSON.parse(res.data);
        if (data.success) {
          wx.showToast({ title: '上传成功', icon: 'success' });
          app.updatePoints(20);
        } else {
          wx.showToast({ title: data.message, icon: 'none' });
        }
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({ title: '上传失败', icon: 'none' });
      }
    });
  },

  generateShareCard() {
    if (!this.data.arContent) {
      wx.showToast({ title: '请先体验AR内容', icon: 'none' });
      return;
    }

    wx.showModal({
      title: '分享卡片',
      content: '生成分享卡片功能开发中...',
      showCancel: false
    });
  },

  viewCollection(e) {
    const collectionId = e.currentTarget.dataset.id;
    const collection = this.data.userCollections.find(c => c.id === collectionId);
    
    if (collection) {
      wx.showModal({
        title: collection.title,
        content: collection.description,
        showCancel: false,
        confirmText: '知道了'
      });
    }
  }
});
