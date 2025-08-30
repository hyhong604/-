App({
  globalData: {
    userInfo: null,
    currentCity: '万州区',
    cities: ['万州区', '重庆市', '成都市', '西安市'],
    userPoints: 0,
    isAdmin: false,
    isMerchant: false,
    apiBaseUrl: 'https://api.qinglvtong.com',
    version: '1.0.0'
  },

  onLaunch() {
    console.log('轻旅通小程序启动');
    this.initApp();
  },

  onShow() {
    console.log('小程序显示');
  },

  onHide() {
    console.log('小程序隐藏');
  },

  // 初始化应用
  initApp() {
    this.checkLoginStatus();
    this.loadUserPoints();
    this.checkUserRole();
    this.initLocation();
  },

  // 检查登录状态
  checkLoginStatus() {
    const token = wx.getStorageSync('token');
    if (token) {
      this.validateToken(token);
    }
  },

  // 验证token
  validateToken(token) {
    wx.request({
      url: `${this.globalData.apiBaseUrl}/auth/validate`,
      method: 'POST',
      header: { 'Authorization': `Bearer ${token}` },
      success: (res) => {
        if (res.data.valid) {
          this.globalData.userInfo = res.data.userInfo;
          this.globalData.userPoints = res.data.userPoints;
        } else {
          wx.removeStorageSync('token');
        }
      },
      fail: () => {
        wx.removeStorageSync('token');
      }
    });
  },

  // 加载用户积分
  loadUserPoints() {
    const token = wx.getStorageSync('token');
    if (token) {
      wx.request({
        url: `${this.globalData.apiBaseUrl}/user/points`,
        header: { 'Authorization': `Bearer ${token}` },
        success: (res) => {
          this.globalData.userPoints = res.data.points;
        }
      });
    }
  },

  // 检查用户角色
  checkUserRole() {
    const token = wx.getStorageSync('token');
    if (token) {
      wx.request({
        url: `${this.globalData.apiBaseUrl}/user/role`,
        header: { 'Authorization': `Bearer ${token}` },
        success: (res) => {
          this.globalData.isAdmin = res.data.isAdmin;
          this.globalData.isMerchant = res.data.isMerchant;
        }
      });
    }
  },

  // 初始化定位
  initLocation() {
    wx.getLocation({
      type: 'gcj02',
      success: (res) => {
        this.globalData.currentLocation = {
          latitude: res.latitude,
          longitude: res.longitude
        };
        this.detectCurrentCity(res.latitude, res.longitude);
      },
      fail: () => {
        console.log('获取位置失败');
      }
    });
  },

  // 检测当前城市
  detectCurrentCity(latitude, longitude) {
    wx.request({
      url: `${this.globalData.apiBaseUrl}/location/city`,
      method: 'POST',
      data: { latitude, longitude },
      success: (res) => {
        if (res.data.city) {
          this.globalData.currentCity = res.data.city;
        }
      }
    });
  },

  // 切换城市
  switchCity(cityName) {
    this.globalData.currentCity = cityName;
    wx.setStorageSync('currentCity', cityName);
    
    // 通知所有页面城市已切换
    const pages = getCurrentPages();
    pages.forEach(page => {
      if (page.onCityChanged) {
        page.onCityChanged(cityName);
      }
    });
  },

  // 获取用户信息
  getUserInfo() {
    return new Promise((resolve, reject) => {
      if (this.globalData.userInfo) {
        resolve(this.globalData.userInfo);
        return;
      }

      wx.getUserProfile({
        desc: '用于完善用户资料',
        success: (res) => {
          this.globalData.userInfo = res.userInfo;
          resolve(res.userInfo);
        },
        fail: reject
      });
    });
  },

  // 登录
  login() {
    return new Promise((resolve, reject) => {
      wx.login({
        success: (res) => {
          if (res.code) {
            wx.request({
              url: `${this.globalData.apiBaseUrl}/auth/login`,
              method: 'POST',
              data: { code: res.code },
              success: (res) => {
                if (res.data.token) {
                  wx.setStorageSync('token', res.data.token);
                  this.globalData.userInfo = res.data.userInfo;
                  this.globalData.userPoints = res.data.userPoints;
                  resolve(res.data);
                } else {
                  reject(new Error('登录失败'));
                }
              },
              fail: reject
            });
          } else {
            reject(new Error('获取code失败'));
          }
        },
        fail: reject
      });
    });
  },

  // 更新积分
  updatePoints(points) {
    this.globalData.userPoints += points;
    // 同步到服务器
    const token = wx.getStorageSync('token');
    if (token) {
      wx.request({
        url: `${this.globalData.apiBaseUrl}/user/points/update`,
        method: 'POST',
        header: { 'Authorization': `Bearer ${token}` },
        data: { points: this.globalData.userPoints }
      });
    }
  }
});
