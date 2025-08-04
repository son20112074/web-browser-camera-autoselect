<template>
  <div class="camera-app">
    <div class="container">
      <h1 class="title">📸 Camera Web Demo</h1>
      
      <!-- Camera View -->
      <div class="camera-container" v-if="!capturedImage">
        <video 
          ref="video" 
          class="camera-video" 
          autoplay 
          playsinline
          muted
        ></video>
        
        <!-- Camera Controls -->
        <div class="camera-controls">
          <button 
            @click="startCamera" 
            class="btn btn-primary"
            :disabled="isStreamActive"
          >
            🎥 Bật Camera
          </button>
          
          <button 
            @click="capturePhoto" 
            class="btn btn-capture"
            :disabled="!isStreamActive"
          >
            📷 Chụp Ảnh
          </button>

          <button 
            @click="autoSelectBestCamera" 
            class="btn btn-secondary"
            :disabled="!isStreamActive"
          >
            🎯 Chọn Camera Tốt Nhất
          </button>
          
          <!-- Zoom Controls -->
          <div class="zoom-controls" v-if="isStreamActive && maxZoom > minZoom">
            <div class="zoom-info">
              <span class="zoom-label">🔍 Zoom: {{ getZoomPercentage() }}%</span>
              <span class="zoom-value">{{ zoomLevel.toFixed(1) }}x</span>
            </div>
            
            <div class="zoom-buttons">
              <button 
                @click="zoomOut" 
                class="btn btn-zoom"
                :disabled="zoomLevel <= minZoom"
              >
                ➖
              </button>
              
              <button 
                @click="resetZoom" 
                class="btn btn-zoom-reset"
              >
                🔄 Reset
              </button>
              
              <button 
                @click="zoomIn" 
                class="btn btn-zoom"
                :disabled="zoomLevel >= maxZoom"
              >
                ➕
              </button>
            </div>
            
            <!-- Zoom Slider -->
            <div class="zoom-slider-container">
              <input 
                type="range" 
                :min="minZoom" 
                :max="maxZoom" 
                :step="zoomStep"
                :value="zoomLevel"
                @input="setZoom(parseFloat($event.target.value))"
                class="zoom-slider"
              />
            </div>
          </div>
        </div>
      </div>
      
      <!-- Captured Image View -->
      <div class="captured-container" v-if="capturedImage">
        <img :src="capturedImage" class="captured-image" alt="Ảnh đã chụp" />
        
        <div class="captured-controls">
          <button @click="retakePhoto" class="btn btn-secondary">
            🔄 Chụp Lại
          </button>
          
          <button @click="downloadImage" class="btn btn-primary">
            💾 Tải Xuống
          </button>
        </div>
      </div>
      
      <!-- Error Message -->
      <div class="error-message" v-if="errorMessage">
        <p>{{ errorMessage }}</p>
        <button @click="errorMessage = ''" class="btn btn-secondary">
          Đóng
        </button>
      </div>
      
      <!-- Loading -->
      <div class="loading" v-if="isLoading">
        <div class="spinner"></div>
        <p>Đang tải camera...</p>
      </div>
      
      <!-- Available Cameras -->
      <div class="camera-list">
        <h3>📹 Danh sách Camera Sau</h3>
        
        <div class="camera-items">
          <div 
            v-for="camera in backCameras" 
            :key="camera.deviceId"
            class="camera-item"
            :class="{ active: selectedCameraId === camera.deviceId }"
            @click="selectCamera(camera.deviceId)"
          >
            <div class="camera-info">
              <span class="camera-label">{{ camera.label }}</span>
              <span class="camera-id">{{ camera.deviceId.slice(0, 20) }}...</span>
            </div>
            <div class="camera-badges">  
              <span class="badge badge-score">
                Score: {{ camera.score }}
              </span>
            </div>
          </div>
        </div>
      </div>
      
      <!-- Current Device Info -->
      <div class="current-device" v-if="currentDeviceInfo">
        <h3>🎯 Camera Hiện Tại</h3>
        <div class="device-details">
          <div class="detail-item">
            <strong>Device ID:</strong>
            <span class="device-id">{{ currentDeviceInfo.deviceId }}</span>
          </div>
          <div class="detail-item">
            <strong>Độ phân giải:</strong>
            <span>{{ currentDeviceInfo.width }} x {{ currentDeviceInfo.height }}</span>
          </div>
          <div class="detail-item">
            <strong>Frame Rate:</strong>
            <span>{{ currentDeviceInfo.frameRate }} fps</span>
          </div>
          <div class="detail-item">
            <strong>Tỷ lệ khung hình:</strong>
            <span>{{ currentDeviceInfo.aspectRatio }}</span>
          </div>
          <div class="detail-item" v-if="maxZoom > minZoom">
            <strong>Zoom:</strong>
            <span class="zoom-info-display">
              {{ zoomLevel.toFixed(1) }}x ({{ getZoomPercentage() }}%)
            </span>
          </div>
        </div>
      </div>
      
      <!-- Copy All Info Button at bottom -->
      <div class="copy-all-info-section">
        <button @click="copyAllInfo" class="btn btn-primary btn-copy-all">
          📋 Copy Tất Cả Thông Tin
        </button>
        <div v-if="copySuccess" class="copy-notification success">
          ✅ Đã copy thành công!
        </div>
        <div v-if="copyError" class="copy-notification error">
          ❌ Lỗi copy: {{ copyError }}
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'App',
  data() {
    return {
      video: null,
      stream: null,
      capturedImage: null,
      isStreamActive: false,
      isLoading: false,
      errorMessage: '',
      facingMode: 'environment', // 'environment' for back camera, 'user' for front camera
      availableCameras: [],
      selectedCameraId: null,
      currentDeviceInfo: null,
      showCapabilities: false,
      deviceInfo: null,
      showDeviceDetails: false,
      showDebugInfo: false,
      copySuccess: false,
      copyError: '',
      zoomLevel: 1,
      maxZoom: 1,
      minZoom: 1,
      zoomStep: 0.1,
      showZoomControls: false
    }
  },
  mounted() {
    this.video = this.$refs.video
    this.getAvailableCameras()
    this.getDeviceInfo()
  },
  computed: {
    backCameras() {
      return this.availableCameras.filter(camera => {
        // Only show cameras with facingMode "environment" (back cameras)
        if (camera.capabilities && camera.capabilities.facingMode) {
          return camera.capabilities.facingMode.includes('environment')
        }
        return false
      })
    }
  },
  methods: {
    async startCamera() {
      this.isLoading = true
      this.errorMessage = ''
      
      try {
        // Stop existing stream if any
        if (this.stream) {
          this.stream.getTracks().forEach(track => track.stop())
        }
        
        // Get camera stream
        const constraints = {
          video: {
            width: { ideal: 1920 },
            height: { ideal: 1080 }
          }
        }
        
        // Use specific device if selected, otherwise use facing mode
        if (this.selectedCameraId) {
          constraints.video.deviceId = { exact: this.selectedCameraId }
        } else if (this.facingMode) {
          constraints.video.facingMode = this.facingMode
        }
        
        this.stream = await navigator.mediaDevices.getUserMedia(constraints)
        
        this.video.srcObject = this.stream
        this.isStreamActive = true
        
        // Update current device info
        this.currentDeviceInfo = this.getCurrentDeviceInfo()
        
        // Get zoom capabilities
        await this.getZoomCapabilities()
        
      } catch (error) {
        console.error('Camera error:', error)
        this.errorMessage = 'Không thể truy cập camera. Vui lòng kiểm tra quyền truy cập.'
      } finally {
        this.isLoading = false
      }
    },
    
    capturePhoto() {
      if (!this.isStreamActive) return
      
      const canvas = document.createElement('canvas')
      const context = canvas.getContext('2d')
      
      // Set canvas size to match video
      canvas.width = this.video.videoWidth
      canvas.height = this.video.videoHeight
      
      // Draw video frame to canvas
      context.drawImage(this.video, 0, 0, canvas.width, canvas.height)
      
      // Convert to data URL
      this.capturedImage = canvas.toDataURL('image/jpeg', 0.8)
      
      // Stop the stream
      this.stopCamera()
    },
    
    stopCamera() {
      if (this.stream) {
        this.stream.getTracks().forEach(track => track.stop())
        this.stream = null
      }
      this.isStreamActive = false
    },
    
    switchCamera() {
      // If we have available cameras, cycle through them
      if (this.availableCameras.length > 0) {
        const currentIndex = this.availableCameras.findIndex(cam => cam.deviceId === this.selectedCameraId)
        const nextIndex = (currentIndex + 1) % this.availableCameras.length
        this.selectCamera(this.availableCameras[nextIndex].deviceId)
      } else {
        // Fallback to facing mode switching
        this.facingMode = this.facingMode === 'environment' ? 'user' : 'environment'
        this.selectedCameraId = null
        this.startCamera()
      }
    },
    
    retakePhoto() {
      this.capturedImage = null
      this.startCamera()
    },
    
    downloadImage() {
      if (!this.capturedImage) return
      
      const link = document.createElement('a')
      link.download = `photo_${Date.now()}.jpg`
      link.href = this.capturedImage
      link.click()
    },
    
    async getAvailableCameras() {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices()
        const videoDevices = devices.filter(device => device.kind === 'videoinput')
        
        this.availableCameras = videoDevices.map(device => ({
          deviceId: device.deviceId,
          label: device.label || `Camera ${device.deviceId.slice(0, 8)}...`,
          groupId: device.groupId,
          isWideAngle: false, // Will be updated when we get capabilities
          capabilities: null
        }))
        
        console.log('Available cameras:', this.availableCameras)
        
        // If no labels are available, request permission to get proper labels
        if (this.availableCameras.some(cam => cam.label.includes('Camera'))) {
          try {
            const tempStream = await navigator.mediaDevices.getUserMedia({ video: true })
            tempStream.getTracks().forEach(track => track.stop())
            
            // Re-enumerate devices to get proper labels
            const devicesWithLabels = await navigator.mediaDevices.enumerateDevices()
            const videoDevicesWithLabels = devicesWithLabels.filter(device => device.kind === 'videoinput')
            
            this.availableCameras = videoDevicesWithLabels.map(device => ({
              deviceId: device.deviceId,
              label: device.label || `Camera ${device.deviceId.slice(0, 8)}...`,
              groupId: device.groupId,
              isWideAngle: false,
              capabilities: null
            }))
          } catch (permError) {
            console.log('Permission not granted, using device IDs as labels')
          }
        }
        
        // Get capabilities for each camera to detect wide-angle
        await this.updateCameraCapabilities()
        
        // Auto-select main camera as default
        await this.autoSelectMainCamera()
        
      } catch (error) {
        console.error('Error getting cameras:', error)
        this.errorMessage = 'Không thể lấy danh sách camera.'
      }
    },
    
    async selectCamera(deviceId) {
      this.selectedCameraId = deviceId
      this.facingMode = undefined // Reset facing mode when selecting specific camera
      await this.startCamera()
    },
    
    getCurrentDeviceInfo() {
      if (!this.stream) return null
      
      const videoTrack = this.stream.getVideoTracks()[0]
      if (!videoTrack) return null
      
      const settings = videoTrack.getSettings()
      const capabilities = videoTrack.getCapabilities()
      
      return {
        deviceId: videoTrack.getSettings().deviceId,
        width: settings.width,
        height: settings.height,
        frameRate: settings.frameRate,
        aspectRatio: settings.aspectRatio,
        capabilities: capabilities,
        isWideAngle: this.isWideAngleCamera(capabilities)
      }
    },
    
    async updateCameraCapabilities() {
      for (let camera of this.availableCameras) {
        try {
          // Get stream for this specific camera
          const stream = await navigator.mediaDevices.getUserMedia({
            video: {
              deviceId: { exact: camera.deviceId }
            }
          })
          
          const videoTrack = stream.getVideoTracks()[0]
          if (videoTrack) {
            const capabilities = videoTrack.getCapabilities()
            camera.capabilities = capabilities
            camera.isWideAngle = this.isWideAngleCamera(capabilities)
            
            // Calculate camera score for selection
            camera.score = this.calculateCameraScore(capabilities, camera)
            
            console.log(`Camera ${camera.label}:`, {
              deviceId: camera.deviceId,
              isWideAngle: camera.isWideAngle,
              score: camera.score,
              capabilities: capabilities
            })
          }
          
          // Stop the stream
          stream.getTracks().forEach(track => track.stop())
          
        } catch (error) {
          console.error(`Error getting capabilities for camera ${camera.label}:`, error)
        }
      }
    },
    
    calculateCameraScore(capabilities, camera) {
      let score = 0
      
      // Only consider environment-facing cameras (back cameras)
      if (!capabilities.facingMode || !capabilities.facingMode.includes('environment')) {
        return -9999 // Reject non-environment cameras
      }
      
      // Base score for environment-facing cameras
      score += 1000
      
      // Primary scoring based on zoom.min (most important)
      if (capabilities.zoom && capabilities.zoom.min !== undefined) {
        if (capabilities.zoom.min === 1) {
          // Main camera (zoom.min = 1) - strongly prefer this
          score += 2000
        } else if (capabilities.zoom.min < 1) {
          // Ultra-wide camera (zoom.min < 1, usually 0.5) - penalize
          score -= 1000
        }
      }
      
      // Secondary scoring for other capabilities
      // Prefer cameras with zoom capability
      if (capabilities.zoom) {
        score += 200
      }
      
      // Prefer cameras with focus capabilities
      if (capabilities.focusMode && capabilities.focusMode.length > 0) {
        score += 100
      }
      
      // Prefer cameras with exposure control
      if (capabilities.exposureMode && capabilities.exposureMode.length > 0) {
        score += 50
      }
      
      // Prefer cameras with focusDistance in main camera range (0.1-0.2)
      if (capabilities.focusDistance && capabilities.focusDistance.min !== undefined) {
        const focusDist = capabilities.focusDistance.min
        if (focusDist >= 0.1 && focusDist <= 0.2) {
          score += 300 // Main camera focusDistance range
        }
      }
      
      // Light penalty for very high resolution (might be ultra-wide)
      if (capabilities.width && capabilities.width.max > 4000) {
        score -= 200
      }
      
      // Light penalty for very wide aspect ratios
      if (capabilities.aspectRatio && capabilities.aspectRatio.max > 2.0) {
        score -= 100
      }
      
      // Prefer cameras with lower aspect ratio range (less wide-angle)
      if (capabilities.aspectRatio) {
        const aspectRange = capabilities.aspectRatio.max - capabilities.aspectRatio.min
        score += (500 - aspectRange * 50) // Reduced penalty
      }
      
      console.log(`Camera ${camera.label} score breakdown:`, {
        label: camera.label,
        zoomMin: capabilities.zoom?.min,
        focusDistance: capabilities.focusDistance?.min,
        maxResolution: capabilities.width?.max,
        aspectRatioMax: capabilities.aspectRatio?.max,
        finalScore: score
      })
      
      return score
    },
    
    async autoSelectMainCamera() {
      if (this.availableCameras.length === 0) return
      
      // Use computed backCameras property
      const backCameras = this.backCameras
      
      if (backCameras.length === 0) {
        console.log('No back cameras available')
        return
      }
      
      // Select the best camera by score (highest score first)
      const sortedCameras = backCameras.sort((a, b) => {
        const scoreA = a.score || 0
        const scoreB = b.score || 0
        return scoreB - scoreA // Highest score first
      })
      
      console.log('Available back cameras sorted by score:', sortedCameras.map(c => ({
        label: c.label,
        score: c.score,
        zoomMin: c.capabilities?.zoom?.min,
        isWideAngle: c.isWideAngle
      })))
      
      // Select the best camera (highest score)
      const bestCamera = sortedCameras[0]
      if (bestCamera) {
        console.log(`Auto-selecting best back camera as default: ${bestCamera.label} (score: ${bestCamera.score})`)
        await this.selectCamera(bestCamera.deviceId)
      }
    },
    
    async autoSelectBestCamera() {
      if (this.availableCameras.length === 0) return
      
      // Use computed backCameras property
      const backCameras = this.backCameras
      
      if (backCameras.length === 0) {
        console.log('No back cameras available')
        return
      }
      
      // Select the best camera by score (highest score first)
      const sortedCameras = backCameras.sort((a, b) => {
        const scoreA = a.score || 0
        const scoreB = b.score || 0
        return scoreB - scoreA // Highest score first
      })
      
      console.log('Available back cameras sorted by score:', sortedCameras.map(c => ({
        label: c.label,
        score: c.score,
        zoomMin: c.capabilities?.zoom?.min,
        isWideAngle: c.isWideAngle
      })))
      
      // Select the best camera (highest score)
      const bestCamera = sortedCameras[0]
      if (bestCamera) {
        console.log(`Auto-selecting best back camera: ${bestCamera.label} (score: ${bestCamera.score})`)
        await this.selectCamera(bestCamera.deviceId)
      }
    },
    
    isWideAngleCamera(capabilities) {
      if (!capabilities) return false
      
      // Method 1: Check zoom.min (most reliable indicator)
      if (capabilities.zoom && capabilities.zoom.min !== undefined) {
        if (capabilities.zoom.min < 1) {
          // Ultra-wide camera (zoom.min < 1, usually 0.5)
          return true
        }
      }
      
      // Method 2: Check resolution (ultra-wide cameras have very high max resolution)
      if (capabilities.width && capabilities.width.max) {
        // Ultra-wide cameras typically have max resolution > 4000px
        if (capabilities.width.max > 4000) {
          return true
        }
      }
      
      // Method 3: Check aspect ratio capabilities
      if (capabilities.aspectRatio) {
        const { min, max } = capabilities.aspectRatio
        // Ultra-wide cameras have very wide aspect ratios
        if (min && max && max > 2.0) {
          return true
        }
      }
      
      // Method 4: Check if it's labeled as wide-angle in device label
      const camera = this.availableCameras.find(cam => 
        cam.capabilities === capabilities
      )
      if (camera && camera.label) {
        const label = camera.label.toLowerCase()
        return label.includes('wide') || 
               label.includes('ultra') || 
               label.includes('0.5x') ||
               label.includes('0.6x') ||
               label.includes('0.7x') ||
               label.includes('ultra-wide')
      }
      
      // Method 5: Check resolution ratio (ultra-wide often has higher max resolution)
      if (capabilities.width && capabilities.height) {
        const { max: maxWidth } = capabilities.width
        const { max: maxHeight } = capabilities.height
        
        if (maxWidth && maxHeight) {
          const maxResolution = maxWidth * maxHeight
          // Ultra-wide cameras typically have very high resolution
          if (maxResolution > 12000000) { // > 12MP
            return true
          }
        }
      }
      
      return false
    },
    
    getDeviceInfo() {
      const userAgent = navigator.userAgent
      const platform = navigator.platform
      const language = navigator.language
      const cookieEnabled = navigator.cookieEnabled
      const onLine = navigator.onLine
      const doNotTrack = navigator.doNotTrack
      
      // Get screen information
      const screenInfo = {
        width: screen.width,
        height: screen.height,
        availWidth: screen.availWidth,
        availHeight: screen.availHeight,
        colorDepth: screen.colorDepth,
        pixelDepth: screen.pixelDepth
      }
      
      // Get window information
      const windowInfo = {
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight,
        outerWidth: window.outerWidth,
        outerHeight: window.outerHeight
      }
      
      // Detect device type
      let deviceType = 'Unknown'
      let deviceName = 'Unknown Device'
      
      // Mobile detection
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent)
      const isTablet = /iPad|Android(?=.*\bMobile\b)(?=.*\bSafari\b)/i.test(userAgent)
      const isDesktop = !isMobile && !isTablet
      
      if (isMobile) {
        deviceType = 'Mobile'
        // Detect specific mobile devices using multiple methods
        if (/iPhone/i.test(userAgent)) {
          deviceName = this.detectIPhoneModel(userAgent, screenInfo)
        } else if (/Android/i.test(userAgent)) {
          deviceName = this.detectAndroidDevice(userAgent, screenInfo)
        } else if (/iPad/i.test(userAgent)) {
          deviceName = this.detectIPadModel(userAgent, screenInfo)
        } else {
          deviceName = 'Mobile Device'
        }
      } else if (isTablet) {
        deviceType = 'Tablet'
        deviceName = 'Tablet Device'
      } else {
        deviceType = 'Desktop'
        deviceName = 'Desktop Computer'
      }
      
      // Get browser information
      const browserInfo = this.detectBrowser(userAgent)
      
      this.deviceInfo = {
        deviceType,
        deviceName,
        userAgent,
        platform,
        language,
        cookieEnabled,
        onLine,
        doNotTrack,
        screenInfo,
        windowInfo,
        browserInfo,
        isMobile,
        isTablet,
        isDesktop
      }
      
      console.log('Device Info:', this.deviceInfo)
      console.log('User Agent:', userAgent)
      console.log('Screen Info:', screenInfo)
    },
    
    detectIPhoneModel(userAgent, screenInfo) {
      // iPhone model detection based on user agent and screen resolution
      const screenWidth = screenInfo.width
      const screenHeight = screenInfo.height
      
      // iPhone 15 series (iOS 17)
      if (/iPhone OS 17_0/i.test(userAgent)) {
        if (screenWidth === 393 && screenHeight === 852) return 'iPhone 15 Pro'
        if (screenWidth === 430 && screenHeight === 932) return 'iPhone 15 Pro Max'
        if (screenWidth === 393 && screenHeight === 852) return 'iPhone 15'
        if (screenWidth === 430 && screenHeight === 932) return 'iPhone 15 Plus'
        return 'iPhone 15 Series'
      }
      
      // iPhone 14 series (iOS 16)
      if (/iPhone OS 16_0/i.test(userAgent)) {
        if (screenWidth === 393 && screenHeight === 852) return 'iPhone 14 Pro'
        if (screenWidth === 430 && screenHeight === 932) return 'iPhone 14 Pro Max'
        if (screenWidth === 390 && screenHeight === 844) return 'iPhone 14'
        if (screenWidth === 428 && screenHeight === 926) return 'iPhone 14 Plus'
        return 'iPhone 14 Series'
      }
      
      // iPhone 13 series (iOS 15)
      if (/iPhone OS 15_0/i.test(userAgent)) {
        if (screenWidth === 390 && screenHeight === 844) return 'iPhone 13 Pro'
        if (screenWidth === 428 && screenHeight === 926) return 'iPhone 13 Pro Max'
        if (screenWidth === 390 && screenHeight === 844) return 'iPhone 13'
        if (screenWidth === 428 && screenHeight === 926) return 'iPhone 13 mini'
        return 'iPhone 13 Series'
      }
      
      // iPhone 12 series (iOS 14)
      if (/iPhone OS 14_0/i.test(userAgent)) {
        if (screenWidth === 390 && screenHeight === 844) return 'iPhone 12 Pro'
        if (screenWidth === 428 && screenHeight === 926) return 'iPhone 12 Pro Max'
        if (screenWidth === 390 && screenHeight === 844) return 'iPhone 12'
        if (screenWidth === 375 && screenHeight === 812) return 'iPhone 12 mini'
        return 'iPhone 12 Series'
      }
      
      // iPhone 11 series (iOS 13)
      if (/iPhone OS 13_0/i.test(userAgent)) {
        if (screenWidth === 414 && screenHeight === 896) return 'iPhone 11 Pro Max'
        if (screenWidth === 375 && screenHeight === 812) return 'iPhone 11 Pro'
        if (screenWidth === 414 && screenHeight === 896) return 'iPhone 11'
        return 'iPhone 11 Series'
      }
      
      // iPhone XS/XR series (iOS 12)
      if (/iPhone OS 12_0/i.test(userAgent)) {
        if (screenWidth === 414 && screenHeight === 896) return 'iPhone XS Max'
        if (screenWidth === 375 && screenHeight === 812) return 'iPhone XS'
        if (screenWidth === 414 && screenHeight === 896) return 'iPhone XR'
        return 'iPhone XS/XR Series'
      }
      
      // iPhone X (iOS 11)
      if (/iPhone OS 11_0/i.test(userAgent)) {
        if (screenWidth === 375 && screenHeight === 812) return 'iPhone X'
        return 'iPhone X'
      }
      
      // Generic iPhone detection
      if (/iPhone/i.test(userAgent)) {
        return 'iPhone'
      }
      
      return 'iPhone (Unknown Model)'
    },
    
    detectAndroidDevice(userAgent, screenInfo) {
      // Samsung devices
      if (/Samsung/i.test(userAgent)) {
        // Samsung Galaxy S series
        if (/SM-G998/i.test(userAgent)) return 'Samsung Galaxy S21 Ultra'
        if (/SM-G991/i.test(userAgent)) return 'Samsung Galaxy S21'
        if (/SM-G973/i.test(userAgent)) return 'Samsung Galaxy S10'
        if (/SM-G950/i.test(userAgent)) return 'Samsung Galaxy S8'
        if (/SM-G960/i.test(userAgent)) return 'Samsung Galaxy S9'
        if (/SM-G970/i.test(userAgent)) return 'Samsung Galaxy S10e'
        if (/SM-G975/i.test(userAgent)) return 'Samsung Galaxy S10+'
        if (/SM-G980/i.test(userAgent)) return 'Samsung Galaxy S20'
        if (/SM-G981/i.test(userAgent)) return 'Samsung Galaxy S20+'
        if (/SM-G985/i.test(userAgent)) return 'Samsung Galaxy S20+'
        if (/SM-G986/i.test(userAgent)) return 'Samsung Galaxy S20+ 5G'
        if (/SM-G988/i.test(userAgent)) return 'Samsung Galaxy S20 Ultra'
        if (/SM-G990/i.test(userAgent)) return 'Samsung Galaxy S21 FE'
        if (/SM-G996/i.test(userAgent)) return 'Samsung Galaxy S22'
        if (/SM-G998/i.test(userAgent)) return 'Samsung Galaxy S22 Ultra'
        if (/SM-G990/i.test(userAgent)) return 'Samsung Galaxy S23'
        if (/SM-G998/i.test(userAgent)) return 'Samsung Galaxy S23 Ultra'
        
        // Samsung Galaxy Note series
        if (/SM-N970/i.test(userAgent)) return 'Samsung Galaxy Note 10'
        if (/SM-N971/i.test(userAgent)) return 'Samsung Galaxy Note 10+'
        if (/SM-N976/i.test(userAgent)) return 'Samsung Galaxy Note 10+ 5G'
        if (/SM-N980/i.test(userAgent)) return 'Samsung Galaxy Note 20'
        if (/SM-N981/i.test(userAgent)) return 'Samsung Galaxy Note 20 Ultra'
        if (/SM-N986/i.test(userAgent)) return 'Samsung Galaxy Note 20 Ultra 5G'
        if (/SM-N970/i.test(userAgent)) return 'Samsung Galaxy Note 10 Lite'
        
        // Samsung Galaxy A series
        if (/SM-A505/i.test(userAgent)) return 'Samsung Galaxy A50'
        if (/SM-A515/i.test(userAgent)) return 'Samsung Galaxy A51'
        if (/SM-A525/i.test(userAgent)) return 'Samsung Galaxy A52'
        if (/SM-A535/i.test(userAgent)) return 'Samsung Galaxy A53'
        if (/SM-A545/i.test(userAgent)) return 'Samsung Galaxy A54'
        if (/SM-A705/i.test(userAgent)) return 'Samsung Galaxy A70'
        if (/SM-A715/i.test(userAgent)) return 'Samsung Galaxy A71'
        if (/SM-A725/i.test(userAgent)) return 'Samsung Galaxy A72'
        if (/SM-A735/i.test(userAgent)) return 'Samsung Galaxy A73'
        
        // Samsung Galaxy Z series (Foldables)
        if (/SM-F900/i.test(userAgent)) return 'Samsung Galaxy Fold'
        if (/SM-F916/i.test(userAgent)) return 'Samsung Galaxy Z Fold 2'
        if (/SM-F926/i.test(userAgent)) return 'Samsung Galaxy Z Fold 3'
        if (/SM-F936/i.test(userAgent)) return 'Samsung Galaxy Z Fold 4'
        if (/SM-F946/i.test(userAgent)) return 'Samsung Galaxy Z Fold 5'
        if (/SM-F700/i.test(userAgent)) return 'Samsung Galaxy Z Flip'
        if (/SM-F721/i.test(userAgent)) return 'Samsung Galaxy Z Flip 3'
        if (/SM-F721/i.test(userAgent)) return 'Samsung Galaxy Z Flip 4'
        if (/SM-F946/i.test(userAgent)) return 'Samsung Galaxy Z Flip 5'
        
        return 'Samsung Device'
      }
      
      // Sony Xperia devices
      if (/Sony/i.test(userAgent) || /Xperia/i.test(userAgent)) {
        if (/XQ-BC52/i.test(userAgent)) return 'Sony Xperia 1 IV'
        if (/XQ-BC72/i.test(userAgent)) return 'Sony Xperia 1 V'
        if (/XQ-BS52/i.test(userAgent)) return 'Sony Xperia 5 IV'
        if (/XQ-BS72/i.test(userAgent)) return 'Sony Xperia 5 V'
        if (/XQ-BE52/i.test(userAgent)) return 'Sony Xperia 10 IV'
        if (/XQ-BE72/i.test(userAgent)) return 'Sony Xperia 10 V'
        if (/XQ-BT52/i.test(userAgent)) return 'Sony Xperia Pro'
        if (/XQ-BT72/i.test(userAgent)) return 'Sony Xperia Pro-I'
        if (/XQ-BT92/i.test(userAgent)) return 'Sony Xperia Pro-II'
        if (/XQ-BC52/i.test(userAgent)) return 'Sony Xperia 1 III'
        if (/XQ-BS52/i.test(userAgent)) return 'Sony Xperia 5 III'
        if (/XQ-BE52/i.test(userAgent)) return 'Sony Xperia 10 III'
        if (/XQ-BC52/i.test(userAgent)) return 'Sony Xperia 1 II'
        if (/XQ-BS52/i.test(userAgent)) return 'Sony Xperia 5 II'
        if (/XQ-BE52/i.test(userAgent)) return 'Sony Xperia 10 II'
        if (/XQ-BC52/i.test(userAgent)) return 'Sony Xperia 1'
        if (/XQ-BS52/i.test(userAgent)) return 'Sony Xperia 5'
        if (/XQ-BE52/i.test(userAgent)) return 'Sony Xperia 10'
        return 'Sony Xperia Device'
      }
      
      // OnePlus devices
      if (/OnePlus/i.test(userAgent)) {
        if (/IN2020/i.test(userAgent)) return 'OnePlus 8'
        if (/IN2021/i.test(userAgent)) return 'OnePlus 8 Pro'
        if (/IN2023/i.test(userAgent)) return 'OnePlus 8T'
        if (/LE2110/i.test(userAgent)) return 'OnePlus 9'
        if (/LE2120/i.test(userAgent)) return 'OnePlus 9 Pro'
        if (/LE2123/i.test(userAgent)) return 'OnePlus 9R'
        if (/LE2125/i.test(userAgent)) return 'OnePlus 9RT'
        if (/NE2210/i.test(userAgent)) return 'OnePlus 10'
        if (/NE2213/i.test(userAgent)) return 'OnePlus 10 Pro'
        if (/NE2215/i.test(userAgent)) return 'OnePlus 10T'
        if (/PJA110/i.test(userAgent)) return 'OnePlus 11'
        if (/PJA110/i.test(userAgent)) return 'OnePlus 11R'
        return 'OnePlus Device'
      }
      
      // Xiaomi devices
      if (/Xiaomi/i.test(userAgent) || /Redmi/i.test(userAgent) || /POCO/i.test(userAgent)) {
        if (/Mi 11/i.test(userAgent)) return 'Xiaomi Mi 11'
        if (/Mi 11 Pro/i.test(userAgent)) return 'Xiaomi Mi 11 Pro'
        if (/Mi 11 Ultra/i.test(userAgent)) return 'Xiaomi Mi 11 Ultra'
        if (/Mi 12/i.test(userAgent)) return 'Xiaomi Mi 12'
        if (/Mi 12 Pro/i.test(userAgent)) return 'Xiaomi Mi 12 Pro'
        if (/Mi 12 Ultra/i.test(userAgent)) return 'Xiaomi Mi 12 Ultra'
        if (/Mi 13/i.test(userAgent)) return 'Xiaomi Mi 13'
        if (/Mi 13 Pro/i.test(userAgent)) return 'Xiaomi Mi 13 Pro'
        if (/Mi 13 Ultra/i.test(userAgent)) return 'Xiaomi Mi 13 Ultra'
        if (/Redmi Note 10/i.test(userAgent)) return 'Xiaomi Redmi Note 10'
        if (/Redmi Note 11/i.test(userAgent)) return 'Xiaomi Redmi Note 11'
        if (/Redmi Note 12/i.test(userAgent)) return 'Xiaomi Redmi Note 12'
        if (/POCO F3/i.test(userAgent)) return 'Xiaomi POCO F3'
        if (/POCO F4/i.test(userAgent)) return 'Xiaomi POCO F4'
        if (/POCO F5/i.test(userAgent)) return 'Xiaomi POCO F5'
        return 'Xiaomi Device'
      }
      
      // Huawei devices
      if (/Huawei/i.test(userAgent)) {
        if (/P40/i.test(userAgent)) return 'Huawei P40'
        if (/P40 Pro/i.test(userAgent)) return 'Huawei P40 Pro'
        if (/P40 Pro\+/i.test(userAgent)) return 'Huawei P40 Pro+'
        if (/P50/i.test(userAgent)) return 'Huawei P50'
        if (/P50 Pro/i.test(userAgent)) return 'Huawei P50 Pro'
        if (/P50 Pocket/i.test(userAgent)) return 'Huawei P50 Pocket'
        if (/P60/i.test(userAgent)) return 'Huawei P60'
        if (/P60 Pro/i.test(userAgent)) return 'Huawei P60 Pro'
        if (/Mate 40/i.test(userAgent)) return 'Huawei Mate 40'
        if (/Mate 40 Pro/i.test(userAgent)) return 'Huawei Mate 40 Pro'
        if (/Mate 50/i.test(userAgent)) return 'Huawei Mate 50'
        if (/Mate 50 Pro/i.test(userAgent)) return 'Huawei Mate 50 Pro'
        if (/Nova 9/i.test(userAgent)) return 'Huawei Nova 9'
        if (/Nova 10/i.test(userAgent)) return 'Huawei Nova 10'
        return 'Huawei Device'
      }
      
      // Google Pixel devices
      if (/Google/i.test(userAgent)) {
        if (/Pixel 4/i.test(userAgent)) return 'Google Pixel 4'
        if (/Pixel 4 XL/i.test(userAgent)) return 'Google Pixel 4 XL'
        if (/Pixel 5/i.test(userAgent)) return 'Google Pixel 5'
        if (/Pixel 6/i.test(userAgent)) return 'Google Pixel 6'
        if (/Pixel 6 Pro/i.test(userAgent)) return 'Google Pixel 6 Pro'
        if (/Pixel 6a/i.test(userAgent)) return 'Google Pixel 6a'
        if (/Pixel 7/i.test(userAgent)) return 'Google Pixel 7'
        if (/Pixel 7 Pro/i.test(userAgent)) return 'Google Pixel 7 Pro'
        if (/Pixel 7a/i.test(userAgent)) return 'Google Pixel 7a'
        if (/Pixel 8/i.test(userAgent)) return 'Google Pixel 8'
        if (/Pixel 8 Pro/i.test(userAgent)) return 'Google Pixel 8 Pro'
        return 'Google Pixel'
      }
      
      // OPPO devices
      if (/OPPO/i.test(userAgent)) {
        if (/Find X3/i.test(userAgent)) return 'OPPO Find X3'
        if (/Find X3 Pro/i.test(userAgent)) return 'OPPO Find X3 Pro'
        if (/Find X5/i.test(userAgent)) return 'OPPO Find X5'
        if (/Find X5 Pro/i.test(userAgent)) return 'OPPO Find X5 Pro'
        if (/Find X6/i.test(userAgent)) return 'OPPO Find X6'
        if (/Find X6 Pro/i.test(userAgent)) return 'OPPO Find X6 Pro'
        if (/Reno 6/i.test(userAgent)) return 'OPPO Reno 6'
        if (/Reno 7/i.test(userAgent)) return 'OPPO Reno 7'
        if (/Reno 8/i.test(userAgent)) return 'OPPO Reno 8'
        if (/Reno 9/i.test(userAgent)) return 'OPPO Reno 9'
        return 'OPPO Device'
      }
      
      // Vivo devices
      if (/vivo/i.test(userAgent)) {
        if (/X60/i.test(userAgent)) return 'vivo X60'
        if (/X70/i.test(userAgent)) return 'vivo X70'
        if (/X80/i.test(userAgent)) return 'vivo X80'
        if (/X90/i.test(userAgent)) return 'vivo X90'
        if (/V21/i.test(userAgent)) return 'vivo V21'
        if (/V23/i.test(userAgent)) return 'vivo V23'
        if (/V25/i.test(userAgent)) return 'vivo V25'
        if (/V27/i.test(userAgent)) return 'vivo V27'
        return 'vivo Device'
      }
      
      // Realme devices
      if (/realme/i.test(userAgent)) {
        if (/GT/i.test(userAgent)) return 'realme GT'
        if (/GT Neo/i.test(userAgent)) return 'realme GT Neo'
        if (/GT Neo 2/i.test(userAgent)) return 'realme GT Neo 2'
        if (/GT Neo 3/i.test(userAgent)) return 'realme GT Neo 3'
        if (/GT Neo 3T/i.test(userAgent)) return 'realme GT Neo 3T'
        if (/GT Neo 4/i.test(userAgent)) return 'realme GT Neo 4'
        if (/9 Pro/i.test(userAgent)) return 'realme 9 Pro'
        if (/9 Pro\+/i.test(userAgent)) return 'realme 9 Pro+'
        if (/10 Pro/i.test(userAgent)) return 'realme 10 Pro'
        if (/10 Pro\+/i.test(userAgent)) return 'realme 10 Pro+'
        return 'realme Device'
      }
      
      // Motorola devices
      if (/Motorola/i.test(userAgent) || /moto/i.test(userAgent)) {
        if (/Edge 20/i.test(userAgent)) return 'Motorola Edge 20'
        if (/Edge 30/i.test(userAgent)) return 'Motorola Edge 30'
        if (/Edge 40/i.test(userAgent)) return 'Motorola Edge 40'
        if (/G100/i.test(userAgent)) return 'Motorola G100'
        if (/G200/i.test(userAgent)) return 'Motorola G200'
        if (/G300/i.test(userAgent)) return 'Motorola G300'
        return 'Motorola Device'
      }
      
      // LG devices
      if (/LG/i.test(userAgent)) {
        if (/G8/i.test(userAgent)) return 'LG G8'
        if (/G8X/i.test(userAgent)) return 'LG G8X'
        if (/V50/i.test(userAgent)) return 'LG V50'
        if (/V60/i.test(userAgent)) return 'LG V60'
        if (/Wing/i.test(userAgent)) return 'LG Wing'
        if (/Velvet/i.test(userAgent)) return 'LG Velvet'
        return 'LG Device'
      }
      
      // Fallback: Try to detect based on screen resolution
      const screenWidth = screenInfo.width
      const screenHeight = screenInfo.height
      const aspectRatio = screenWidth / screenHeight
      
      // Common Android device screen resolutions
      if (screenWidth === 360 && screenHeight === 640) {
        return 'Android Device (Small)'
      }
      if (screenWidth === 360 && screenHeight === 720) {
        return 'Android Device (Medium)'
      }
      if (screenWidth === 360 && screenHeight === 800) {
        return 'Android Device (Large)'
      }
      if (screenWidth === 412 && screenHeight === 915) {
        return 'Android Device (XL)'
      }
      if (screenWidth === 384 && screenHeight === 854) {
        return 'Android Device (Standard)'
      }
      if (screenWidth === 414 && screenHeight === 896) {
        return 'Android Device (iPhone-like)'
      }
      if (screenWidth === 390 && screenHeight === 844) {
        return 'Android Device (Modern)'
      }
      if (screenWidth === 393 && screenHeight === 852) {
        return 'Android Device (Premium)'
      }
      if (screenWidth === 430 && screenHeight === 932) {
        return 'Android Device (Ultra)'
      }
      
      // Detect based on aspect ratio
      if (aspectRatio >= 2.0) {
        return 'Android Device (Ultra-wide)'
      }
      if (aspectRatio >= 1.8) {
        return 'Android Device (Wide)'
      }
      if (aspectRatio >= 1.6) {
        return 'Android Device (Standard)'
      }
      
      return 'Android Device'
    },
    
    async getZoomCapabilities() {
      if (!this.stream) return
      
      const videoTrack = this.stream.getVideoTracks()[0]
      if (!videoTrack) return
      
      try {
        const capabilities = videoTrack.getCapabilities()
        
        if (capabilities.zoom) {
          this.minZoom = capabilities.zoom.min || 1
          this.maxZoom = capabilities.zoom.max || 1
          this.zoomStep = (this.maxZoom - this.minZoom) / 20 || 0.1
          this.zoomLevel = 1 // Reset to default
          
          console.log('Zoom capabilities:', {
            min: this.minZoom,
            max: this.maxZoom,
            step: this.zoomStep
          })
        } else {
          console.log('No zoom capabilities available')
        }
      } catch (error) {
        console.error('Error getting zoom capabilities:', error)
      }
    },
    
    async setZoom(zoomValue) {
      if (!this.stream) return
      
      const videoTrack = this.stream.getVideoTracks()[0]
      if (!videoTrack) return
      
      try {
        // Clamp zoom value to available range
        const clampedZoom = Math.max(this.minZoom, Math.min(this.maxZoom, zoomValue))
        
        await videoTrack.applyConstraints({
          advanced: [{
            zoom: clampedZoom
          }]
        })
        
        this.zoomLevel = clampedZoom
        console.log('Zoom set to:', this.zoomLevel)
        
      } catch (error) {
        console.error('Error setting zoom:', error)
      }
    },
    
    async zoomIn() {
      const newZoom = this.zoomLevel + this.zoomStep
      await this.setZoom(newZoom)
    },
    
    async zoomOut() {
      const newZoom = this.zoomLevel - this.zoomStep
      await this.setZoom(newZoom)
    },
    
    async resetZoom() {
      await this.setZoom(1)
    },
    
    getZoomPercentage() {
      if (this.maxZoom === this.minZoom) return 100
      return Math.round(((this.zoomLevel - this.minZoom) / (this.maxZoom - this.minZoom)) * 100)
    },
    
    async copyCameraInfo() {
      if (!this.currentDeviceInfo) return
      
      try {
        const cameraInfo = {
          deviceId: this.currentDeviceInfo.deviceId,
          resolution: `${this.currentDeviceInfo.width} x ${this.currentDeviceInfo.height}`,
          frameRate: `${this.currentDeviceInfo.frameRate} fps`,
          aspectRatio: this.currentDeviceInfo.aspectRatio,
          isWideAngle: this.currentDeviceInfo.isWideAngle,
          zoomLevel: this.zoomLevel,
          zoomRange: `${this.minZoom}x - ${this.maxZoom}x`,
          zoomMin: this.minZoom,
          zoomMax: this.maxZoom,
          capabilities: this.currentDeviceInfo.capabilities
        }
        
        const infoText = `📷 Camera Information:
Device ID: ${cameraInfo.deviceId}
Resolution: ${cameraInfo.resolution}
Frame Rate: ${cameraInfo.frameRate}
Aspect Ratio: ${cameraInfo.aspectRatio}
Wide Angle: ${cameraInfo.isWideAngle ? 'Yes' : 'No'}
Zoom Level: ${cameraInfo.zoomLevel}x
Zoom Range: ${cameraInfo.zoomRange}
Zoom Min: ${cameraInfo.zoomMin}x
Zoom Max: ${cameraInfo.zoomMax}x
Camera Type: ${cameraInfo.zoomMin === 1 ? 'Main Camera' : 'Ultra-wide Camera'}
Capabilities: ${JSON.stringify(cameraInfo.capabilities, null, 2)}`
        
        await navigator.clipboard.writeText(infoText)
        this.showCopySuccess('Camera information copied!')
        
      } catch (error) {
        console.error('Error copying camera info:', error)
        this.showCopyError('Failed to copy camera info')
      }
    },
    
    async copyDeviceInfo() {
      if (!this.deviceInfo) return
      
      try {
        const deviceInfo = {
          deviceName: this.deviceInfo.deviceName,
          deviceType: this.deviceInfo.deviceType,
          browser: `${this.deviceInfo.browserInfo.name} ${this.deviceInfo.browserInfo.version}`,
          screen: `${this.deviceInfo.screenInfo.width} x ${this.deviceInfo.screenInfo.height}`,
          language: this.deviceInfo.language,
          platform: this.deviceInfo.platform,
          userAgent: this.deviceInfo.userAgent
        }
        
        const infoText = `📱 Device Information:
Device: ${deviceInfo.deviceName}
Type: ${deviceInfo.deviceType}
Browser: ${deviceInfo.browser}
Screen: ${deviceInfo.screen}
Language: ${deviceInfo.language}
Platform: ${deviceInfo.platform}
User Agent: ${deviceInfo.userAgent}`
        
        await navigator.clipboard.writeText(infoText)
        this.showCopySuccess('Device information copied!')
        
      } catch (error) {
        console.error('Error copying device info:', error)
        this.showCopyError('Failed to copy device info')
      }
    },
    
    async copyAllInfo() {
      try {
        // Show loading state
        this.copySuccess = false
        this.copyError = ''
        
        let allInfoText = `📊 COMPLETE CAMERA & DEVICE INFORMATION\n`
        allInfoText += `==========================================\n`
        allInfoText += `Generated at: ${new Date().toLocaleString('vi-VN')}\n\n`
        
        // Device Information
        if (this.deviceInfo) {
          allInfoText += `📱 DEVICE INFORMATION:\n`
          allInfoText += `Device Name: ${this.deviceInfo.deviceName || 'Unknown'}\n`
          allInfoText += `Device Type: ${this.deviceInfo.deviceType || 'Unknown'}\n`
          allInfoText += `Browser: ${this.deviceInfo.browserInfo?.name || 'Unknown'} ${this.deviceInfo.browserInfo?.version || ''}\n`
          allInfoText += `Screen: ${this.deviceInfo.screenInfo?.width || 'Unknown'} x ${this.deviceInfo.screenInfo?.height || 'Unknown'}\n`
          allInfoText += `Language: ${this.deviceInfo.language || 'Unknown'}\n`
          allInfoText += `Platform: ${this.deviceInfo.platform || 'Unknown'}\n`
          allInfoText += `Online: ${this.deviceInfo.onLine ? 'Yes' : 'No'}\n`
          allInfoText += `User Agent: ${this.deviceInfo.userAgent || 'Unknown'}\n\n`
        } else {
          allInfoText += `📱 DEVICE INFORMATION:\n`
          allInfoText += `Status: Device info not available\n\n`
        }
        
        // Camera Stream Status
        allInfoText += `🎥 CAMERA STREAM STATUS:\n`
        allInfoText += `Stream Active: ${this.isStreamActive ? 'Yes' : 'No'}\n`
        allInfoText += `Loading: ${this.isLoading ? 'Yes' : 'No'}\n`
        allInfoText += `Error: ${this.errorMessage || 'None'}\n\n`
        
        // Back Cameras (Filtered)
        allInfoText += `\n📹 BACK CAMERAS (${this.backCameras.length} environment-facing):\n`
        if (this.backCameras.length === 0) {
          allInfoText += `No back cameras available\n`
        } else {
          this.backCameras.forEach((camera, index) => {
            allInfoText += `\n${index + 1}. Back Camera ${index + 1}:\n`
            allInfoText += `   Label: ${camera.label || 'Unknown'}\n`
            allInfoText += `   Device ID: ${camera.deviceId || 'Unknown'}\n`
            allInfoText += `   Score: ${camera.score || 'N/A'}\n`
            allInfoText += `   Is Wide Angle: ${camera.isWideAngle ? 'Yes' : 'No'}\n`
            allInfoText += `   Is Selected: ${this.selectedCameraId === camera.deviceId ? 'Yes' : 'No'}\n`
            
            if (camera.capabilities) {
              allInfoText += `   Capabilities:\n`
              if (camera.capabilities.facingMode) {
                allInfoText += `     Facing Mode: ${JSON.stringify(camera.capabilities.facingMode)}\n`
              }
              if (camera.capabilities.zoom) {
                allInfoText += `     Zoom Range: ${camera.capabilities.zoom.min}x - ${camera.capabilities.zoom.max}x\n`
                allInfoText += `     Zoom Type: ${camera.capabilities.zoom.min === 1 ? 'Main Camera' : 'Ultra-wide'}\n`
              }
              if (camera.capabilities.width) {
                allInfoText += `     Resolution: ${camera.capabilities.width.min}x${camera.capabilities.height?.min || 'N/A'} - ${camera.capabilities.width.max}x${camera.capabilities.height?.max || 'N/A'}\n`
              }
              if (camera.capabilities.frameRate) {
                allInfoText += `     Frame Rate: ${camera.capabilities.frameRate.min} - ${camera.capabilities.frameRate.max} fps\n`
              }
              if (camera.capabilities.focusDistance) {
                allInfoText += `     Focus Distance: ${camera.capabilities.focusDistance.min} - ${camera.capabilities.focusDistance.max || 'N/A'}\n`
              }
              if (camera.capabilities.focusMode) {
                allInfoText += `     Focus Mode: ${JSON.stringify(camera.capabilities.focusMode)}\n`
              }
              if (camera.capabilities.exposureMode) {
                allInfoText += `     Exposure Mode: ${JSON.stringify(camera.capabilities.exposureMode)}\n`
              }
              if (camera.capabilities.whiteBalanceMode) {
                allInfoText += `     White Balance Mode: ${JSON.stringify(camera.capabilities.whiteBalanceMode)}\n`
              }
              if (camera.capabilities.torch) {
                allInfoText += `     Torch: ${camera.capabilities.torch ? 'Yes' : 'No'}\n`
              }
              if (camera.capabilities.backgroundBlur) {
                allInfoText += `     Background Blur: ${JSON.stringify(camera.capabilities.backgroundBlur)}\n`
              }
              if (camera.capabilities.powerEfficient) {
                allInfoText += `     Power Efficient: ${JSON.stringify(camera.capabilities.powerEfficient)}\n`
              }
              
              // Full capabilities JSON
              allInfoText += `   Full Capabilities JSON:\n`
              allInfoText += `     ${JSON.stringify(camera.capabilities, null, 4)}\n`
            } else {
              allInfoText += `   Capabilities: Not available\n`
            }
          })
        }
        
        // Current Camera Info
        if (this.currentDeviceInfo) {
          allInfoText += `\n🎯 CURRENT CAMERA:\n`
          allInfoText += `Device ID: ${this.currentDeviceInfo.deviceId || 'Unknown'}\n`
          allInfoText += `Resolution: ${this.currentDeviceInfo.width || 'Unknown'} x ${this.currentDeviceInfo.height || 'Unknown'}\n`
          allInfoText += `Frame Rate: ${this.currentDeviceInfo.frameRate || 'Unknown'} fps\n`
          allInfoText += `Aspect Ratio: ${this.currentDeviceInfo.aspectRatio || 'Unknown'}\n`
          allInfoText += `Is Wide Angle: ${this.currentDeviceInfo.isWideAngle ? 'Yes' : 'No'}\n`
          
          if (this.maxZoom > this.minZoom) {
            allInfoText += `Zoom Level: ${this.zoomLevel.toFixed(1)}x (${this.getZoomPercentage()}%)\n`
            allInfoText += `Zoom Range: ${this.minZoom}x - ${this.maxZoom}x\n`
            allInfoText += `Zoom Type: ${this.minZoom === 1 ? 'Main Camera' : 'Ultra-wide'}\n`
          }
          
          if (this.currentDeviceInfo.capabilities) {
            allInfoText += `Capabilities:\n`
            const capabilities = this.currentDeviceInfo.capabilities
            
            if (capabilities.facingMode) {
              allInfoText += `  Facing Mode: ${JSON.stringify(capabilities.facingMode)}\n`
            }
            if (capabilities.zoom) {
              allInfoText += `  Zoom Range: ${capabilities.zoom.min}x - ${capabilities.zoom.max}x\n`
              allInfoText += `  Zoom Type: ${capabilities.zoom.min === 1 ? 'Main Camera' : 'Ultra-wide'}\n`
            }
            if (capabilities.width) {
              allInfoText += `  Resolution: ${capabilities.width.min}x${capabilities.height?.min || 'N/A'} - ${capabilities.width.max}x${capabilities.height?.max || 'N/A'}\n`
            }
            if (capabilities.frameRate) {
              allInfoText += `  Frame Rate: ${capabilities.frameRate.min} - ${capabilities.frameRate.max} fps\n`
            }
            if (capabilities.focusDistance) {
              allInfoText += `  Focus Distance: ${capabilities.focusDistance.min} - ${capabilities.focusDistance.max || 'N/A'}\n`
            }
            if (capabilities.focusMode) {
              allInfoText += `  Focus Mode: ${JSON.stringify(capabilities.focusMode)}\n`
            }
            if (capabilities.exposureMode) {
              allInfoText += `  Exposure Mode: ${JSON.stringify(capabilities.exposureMode)}\n`
            }
            if (capabilities.whiteBalanceMode) {
              allInfoText += `  White Balance Mode: ${JSON.stringify(capabilities.whiteBalanceMode)}\n`
            }
            if (capabilities.torch) {
              allInfoText += `  Torch: ${capabilities.torch ? 'Yes' : 'No'}\n`
            }
            if (capabilities.backgroundBlur) {
              allInfoText += `  Background Blur: ${JSON.stringify(capabilities.backgroundBlur)}\n`
            }
            if (capabilities.powerEfficient) {
              allInfoText += `  Power Efficient: ${JSON.stringify(capabilities.powerEfficient)}\n`
            }
            
            // Full capabilities JSON
            allInfoText += `  Full Capabilities JSON:\n`
            allInfoText += `    ${JSON.stringify(capabilities, null, 4)}\n`
          }
          
        } else {
          allInfoText += `\n🎯 CURRENT CAMERA:\n`
          allInfoText += `Status: No camera currently active\n`
        }
        
        // Selected Camera
        if (this.selectedCameraId) {
          allInfoText += `\n✅ SELECTED CAMERA ID: ${this.selectedCameraId}\n`
        } else {
          allInfoText += `\n✅ SELECTED CAMERA ID: None selected\n`
        }
        
        // Captured Image Status
        allInfoText += `\n📸 CAPTURED IMAGE:\n`
        allInfoText += `Has Captured Image: ${this.capturedImage ? 'Yes' : 'No'}\n`
        
        // Copy to clipboard
        await navigator.clipboard.writeText(allInfoText)
        
        // Show success message
        this.copySuccess = true
        this.copyError = ''
        
        // Auto-hide success message after 3 seconds
        setTimeout(() => {
          this.copySuccess = false
        }, 3000)
        
        console.log('All camera and device information copied to clipboard')
        
      } catch (error) {
        console.error('Error copying all info:', error)
        
        // Show error message
        this.copyError = `Failed to copy: ${error.message}`
        this.copySuccess = false
        
        // Auto-hide error message after 5 seconds
        setTimeout(() => {
          this.copyError = ''
        }, 5000)
      }
    },
    
    showCopySuccess(message) {
      // Create temporary success message
      const successDiv = document.createElement('div')
      successDiv.className = 'copy-success'
      successDiv.textContent = message
      document.body.appendChild(successDiv)
      
      // Remove after 3 seconds
      setTimeout(() => {
        if (successDiv.parentNode) {
          successDiv.parentNode.removeChild(successDiv)
        }
      }, 3000)
    },
    
    showCopyError(message) {
      // Create temporary error message
      const errorDiv = document.createElement('div')
      errorDiv.className = 'copy-error'
      errorDiv.textContent = message
      document.body.appendChild(errorDiv)
      
      // Remove after 3 seconds
      setTimeout(() => {
        if (errorDiv.parentNode) {
          errorDiv.parentNode.removeChild(errorDiv)
        }
      }, 3000)
    },
    
    detectIPadModel(userAgent, screenInfo) {
      const screenWidth = screenInfo.width
      const screenHeight = screenInfo.height
      
      // iPad detection based on screen resolution
      if (screenWidth === 1024 && screenHeight === 1366) {
        if (/iPad OS 17_0/i.test(userAgent)) return 'iPad Pro 11" (2023)'
        if (/iPad OS 16_0/i.test(userAgent)) return 'iPad Pro 11" (2022)'
        if (/iPad OS 15_0/i.test(userAgent)) return 'iPad Pro 11" (2021)'
        if (/iPad OS 14_0/i.test(userAgent)) return 'iPad Pro 11" (2020)'
        return 'iPad Pro 11"'
      }
      
      if (screenWidth === 1366 && screenHeight === 1024) {
        if (/iPad OS 17_0/i.test(userAgent)) return 'iPad Pro 12.9" (2023)'
        if (/iPad OS 16_0/i.test(userAgent)) return 'iPad Pro 12.9" (2022)'
        if (/iPad OS 15_0/i.test(userAgent)) return 'iPad Pro 12.9" (2021)'
        if (/iPad OS 14_0/i.test(userAgent)) return 'iPad Pro 12.9" (2020)'
        return 'iPad Pro 12.9"'
      }
      
      if (screenWidth === 768 && screenHeight === 1024) {
        return 'iPad (9th/10th gen)'
      }
      
      if (screenWidth === 810 && screenHeight === 1080) {
        return 'iPad Air (4th/5th gen)'
      }
      
      if (screenWidth === 834 && screenHeight === 1112) {
        return 'iPad Air (4th/5th gen)'
      }
      
      if (/iPad OS 17_0/i.test(userAgent)) return 'iPad Pro (2023)'
      if (/iPad OS 16_0/i.test(userAgent)) return 'iPad Pro (2022)'
      if (/iPad OS 15_0/i.test(userAgent)) return 'iPad Pro (2021)'
      if (/iPad OS 14_0/i.test(userAgent)) return 'iPad Pro (2020)'
      
      return 'iPad'
    },
    
    detectBrowser(userAgent) {
      if (/Chrome/i.test(userAgent)) {
        return {
          name: 'Chrome',
          version: userAgent.match(/Chrome\/(\d+)/)?.[1] || 'Unknown'
        }
      }
      
      if (/Firefox/i.test(userAgent)) {
        return {
          name: 'Firefox',
          version: userAgent.match(/Firefox\/(\d+)/)?.[1] || 'Unknown'
        }
      }
      
      if (/Safari/i.test(userAgent) && !/Chrome/i.test(userAgent)) {
        return {
          name: 'Safari',
          version: userAgent.match(/Version\/(\d+)/)?.[1] || 'Unknown'
        }
      }
      
      if (/Edge/i.test(userAgent)) {
        return {
          name: 'Edge',
          version: userAgent.match(/Edge\/(\d+)/)?.[1] || 'Unknown'
        }
      }
      
      return {
        name: 'Unknown Browser',
        version: 'Unknown'
      }
    }
  },
  
  beforeUnmount() {
    this.stopCamera()
  }
}
</script>

<style scoped>
.camera-app {
  width: 100%;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.container {
  max-width: 500px;
  width: 100%;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 20px;
  padding: 30px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
  backdrop-filter: blur(10px);
}

.title {
  text-align: center;
  margin-bottom: 30px;
  color: #333;
  font-size: 2rem;
  font-weight: 700;
}

.camera-container {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.camera-video {
  width: 100%;
  height: 300px;
  border-radius: 15px;
  object-fit: cover;
  background: #000;
  border: 3px solid #e0e0e0;
}

.camera-controls {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.captured-container {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.captured-image {
  width: 100%;
  border-radius: 15px;
  border: 3px solid #e0e0e0;
}

.captured-controls {
  display: flex;
  gap: 15px;
}

.btn {
  padding: 15px 25px;
  border: none;
  border-radius: 12px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  text-align: center;
  flex: 1;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primary {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 10px 20px rgba(102, 126, 234, 0.3);
}

.btn-secondary {
  background: #f8f9fa;
  color: #333;
  border: 2px solid #e9ecef;
}

.btn-secondary:hover:not(:disabled) {
  background: #e9ecef;
  transform: translateY(-2px);
}

.btn-capture {
  background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%);
  color: white;
  font-size: 1.2rem;
  padding: 20px;
}

.btn-capture:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 10px 20px rgba(255, 107, 107, 0.3);
}

.error-message {
  background: #fff5f5;
  border: 2px solid #fed7d7;
  border-radius: 12px;
  padding: 20px;
  margin-top: 20px;
  text-align: center;
}

.error-message p {
  color: #c53030;
  margin-bottom: 15px;
}

.loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  padding: 40px;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* Mobile Responsive */
@media (max-width: 768px) {
  .container {
    padding: 20px;
    margin: 10px;
  }
  
  .title {
    font-size: 1.5rem;
  }
  
  .camera-video {
    height: 250px;
  }
  
  .btn {
    padding: 12px 20px;
    font-size: 0.9rem;
  }
  
  .captured-controls {
    flex-direction: column;
  }
}

@media (max-width: 480px) {
  .camera-app {
    padding: 10px;
  }
  
  .container {
    padding: 15px;
  }
  
  .camera-video {
    height: 200px;
  }
}

/* Device Info Section */
.device-info-section {
  margin-top: 30px;
  border-top: 2px solid #e0e0e0;
  padding-top: 20px;
}

.current-device-info {
  margin-bottom: 25px;
}

.current-device-info h3 {
  color: #333;
  font-size: 1.2rem;
  margin-bottom: 15px;
  font-weight: 600;
}

.device-name {
  font-weight: 600;
  color: #667eea;
}

.device-type {
  font-weight: 600;
  color: #28a745;
}

.online-status {
  color: #28a745;
  font-weight: 600;
}

.offline-status {
  color: #dc3545;
  font-weight: 600;
}

.device-details-full {
  margin-top: 15px;
  background: #f8f9fa;
  border-radius: 8px;
  padding: 15px;
  border: 1px solid #e0e0e0;
}

.device-details-full h4 {
  margin-bottom: 15px;
  color: #333;
  font-size: 1rem;
}

.device-details-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
}

.detail-group {
  background: white;
  border-radius: 6px;
  padding: 12px;
  border: 1px solid #e0e0e0;
}

.detail-group h5 {
  margin-bottom: 10px;
  color: #333;
  font-size: 0.9rem;
  font-weight: 600;
}

.user-agent {
  font-family: monospace;
  font-size: 0.8rem;
  background: #e9ecef;
  padding: 2px 4px;
  border-radius: 3px;
}

.camera-list {
  margin-bottom: 25px;
}

.camera-list h3,
.current-device h3 {
  color: #333;
  font-size: 1.2rem;
  margin-bottom: 15px;
  font-weight: 600;
}

.camera-items {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 200px;
  overflow-y: auto;
  border: 1px solid #e0e0e0;
  border-radius: 10px;
  padding: 10px;
  background: #f8f9fa;
}

.camera-item {
  display: flex;
  flex-direction: column;
  padding: 12px;
  border-radius: 8px;
  background: white;
  cursor: pointer;
  transition: all 0.3s ease;
  border: 2px solid transparent;
}

.camera-item:hover {
  background: #e3f2fd;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.camera-item.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-color: #667eea;
}

.camera-info {
  display: flex;
  flex-direction: column;
  flex: 1;
}

.camera-badges {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-top: 8px;
}

.badge {
  font-size: 0.7rem;
  padding: 4px 8px;
  border-radius: 12px;
  font-weight: 600;
  text-align: center;
  white-space: nowrap;
}

.badge-wide {
  background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%);
  color: white;
}

.badge-main {
  background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
  color: white;
}

.badge-score {
  background: linear-gradient(135deg, #6c757d 0%, #495057 100%);
  color: white;
  font-size: 0.8em;
}

.badge-capabilities {
  background: #28a745;
  color: white;
}

.wide-angle-indicator {
  color: #ff6b6b;
  font-weight: 600;
}

.normal-camera-indicator {
  color: #28a745;
  font-weight: 600;
}

/* Zoom Controls */
.zoom-controls {
  margin-top: 15px;
  padding: 15px;
  background: rgba(0, 0, 0, 0.8);
  border-radius: 12px;
  backdrop-filter: blur(10px);
}

.zoom-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  color: white;
}

.zoom-label {
  font-weight: 600;
  font-size: 0.9rem;
}

.zoom-value {
  font-weight: 700;
  font-size: 1rem;
  color: #ffd700;
}

.zoom-buttons {
  display: flex;
  gap: 10px;
  margin-bottom: 15px;
  justify-content: center;
}

.btn-zoom {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  border: 2px solid rgba(255, 255, 255, 0.3);
  color: white;
  font-size: 1.2rem;
  font-weight: bold;
  transition: all 0.3s ease;
}

.btn-zoom:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.3);
  transform: scale(1.1);
}

.btn-zoom:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-zoom-reset {
  padding: 8px 16px;
  border-radius: 20px;
  background: rgba(255, 215, 0, 0.8);
  border: none;
  color: #333;
  font-weight: 600;
  font-size: 0.8rem;
  transition: all 0.3s ease;
}

.btn-zoom-reset:hover {
  background: rgba(255, 215, 0, 1);
  transform: scale(1.05);
}

.zoom-slider-container {
  width: 100%;
}

.zoom-slider {
  width: 100%;
  height: 6px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.2);
  outline: none;
  -webkit-appearance: none;
  appearance: none;
}

.zoom-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #ffd700;
  cursor: pointer;
  border: 2px solid white;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
}

.zoom-slider::-moz-range-thumb {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #ffd700;
  cursor: pointer;
  border: 2px solid white;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
}

.zoom-slider::-webkit-slider-track {
  background: rgba(255, 255, 255, 0.2);
  border-radius: 3px;
}

.zoom-slider::-moz-range-track {
  background: rgba(255, 255, 255, 0.2);
  border-radius: 3px;
}

.auto-select-info {
  background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
  color: white;
  padding: 10px 15px;
  border-radius: 8px;
  margin-bottom: 15px;
  font-size: 0.9rem;
  font-weight: 600;
  text-align: center;
}

.auto-select-info p {
  margin: 0;
}

.camera-count {
  background: linear-gradient(135deg, #007bff 0%, #0056b3 100%);
  color: white;
  padding: 8px 12px;
  border-radius: 6px;
  margin-bottom: 15px;
  font-size: 0.8rem;
  font-weight: 600;
  text-align: center;
}

.camera-count p {
  margin: 0;
}

.no-back-cameras {
  background: linear-gradient(135deg, #ffc107 0%, #e0a800 100%);
  color: #333;
  padding: 12px 15px;
  border-radius: 8px;
  margin-top: 15px;
  font-size: 0.9rem;
  font-weight: 600;
  text-align: center;
  border: 2px solid #ffc107;
}

.no-back-cameras p {
  margin: 0;
}

.camera-selection-info {
  margin-top: 20px;
}

.zoom-info-display {
  font-weight: 600;
  color: #ffd700;
}

.main-camera-indicator {
  font-weight: 600;
  color: #28a745;
}

.ultra-wide-indicator {
  font-weight: 600;
  color: #ff6b6b;
}

/* Button Group */
.button-group {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.btn-copy {
  background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
  color: white;
}

.btn-copy:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(40, 167, 69, 0.3);
}

/* Copy Notifications */
.copy-success,
.copy-error {
  position: fixed;
  top: 20px;
  right: 20px;
  padding: 12px 20px;
  border-radius: 8px;
  font-weight: 600;
  font-size: 0.9rem;
  z-index: 9999;
  animation: slideIn 0.3s ease-out;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.copy-success {
  background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
  color: white;
  border-left: 4px solid #155724;
}

.copy-error {
  background: linear-gradient(135deg, #dc3545 0%, #c82333 100%);
  color: white;
  border-left: 4px solid #721c24;
}

@keyframes slideIn {
  from {
    transform: translateX(100%);
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
}

.btn-small {
  padding: 6px 12px;
  font-size: 0.8rem;
}

.capabilities-details {
  margin-top: 15px;
  background: #f8f9fa;
  border-radius: 8px;
  padding: 15px;
  border: 1px solid #e0e0e0;
}

.capabilities-details h4 {
  margin-bottom: 10px;
  color: #333;
  font-size: 1rem;
}

.capabilities-json {
  background: #2d3748;
  color: #e2e8f0;
  padding: 12px;
  border-radius: 6px;
  font-size: 0.75rem;
  overflow-x: auto;
  white-space: pre-wrap;
  word-break: break-all;
  max-height: 200px;
  overflow-y: auto;
}

.debug-info {
  margin-top: 15px;
  background: #f8f9fa;
  border-radius: 8px;
  padding: 15px;
  border: 1px solid #e0e0e0;
}

.debug-info h4 {
  margin-bottom: 15px;
  color: #333;
  font-size: 1rem;
}

.debug-details {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 15px;
}

.debug-group {
  background: white;
  border-radius: 6px;
  padding: 12px;
  border: 1px solid #e0e0e0;
}

.debug-group h5 {
  margin-bottom: 10px;
  color: #333;
  font-size: 0.9rem;
  font-weight: 600;
}

.debug-text {
  background: #2d3748;
  color: #e2e8f0;
  padding: 8px;
  border-radius: 4px;
  font-size: 0.7rem;
  overflow-x: auto;
  white-space: pre-wrap;
  word-break: break-all;
  max-height: 150px;
  overflow-y: auto;
  font-family: monospace;
}

.camera-label {
  font-weight: 600;
  margin-bottom: 5px;
}

.camera-id {
  font-size: 0.8rem;
  opacity: 0.8;
  font-family: monospace;
  word-break: break-all;
}

.current-device {
  margin-top: 20px;
}

.device-details {
  background: #f8f9fa;
  border-radius: 10px;
  padding: 15px;
  border: 1px solid #e0e0e0;
}

.detail-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid #e0e0e0;
}

.detail-item:last-child {
  border-bottom: none;
}

.detail-item strong {
  color: #333;
  font-weight: 600;
}

.device-id {
  font-family: monospace;
  font-size: 0.8rem;
  background: #e9ecef;
  padding: 4px 8px;
  border-radius: 4px;
  word-break: break-all;
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.no-device {
  text-align: center;
  padding: 20px;
  background: #f8f9fa;
  border-radius: 10px;
  border: 1px solid #e0e0e0;
}

.no-device p {
  color: #666;
  font-style: italic;
}

/* Mobile responsive for device info */
@media (max-width: 768px) {
  .device-info-section {
    margin-top: 20px;
  }
  
  .current-device-info h3 {
    font-size: 1rem;
  }
  
  .device-details-grid {
    grid-template-columns: 1fr;
    gap: 15px;
  }
  
  .zoom-controls {
    margin-top: 10px;
    padding: 10px;
  }
  
  .zoom-buttons {
    gap: 8px;
  }
  
  .btn-zoom {
    width: 45px;
    height: 45px;
    font-size: 1rem;
  }
  
  .btn-zoom-reset {
    padding: 6px 12px;
    font-size: 0.7rem;
  }
  
  .button-group {
    flex-direction: column;
    gap: 6px;
  }
  
  .btn-copy {
    font-size: 0.7rem;
    padding: 6px 10px;
  }
  
  .copy-success,
  .copy-error {
    top: 10px;
    right: 10px;
    left: 10px;
    font-size: 0.8rem;
    padding: 10px 15px;
  }
  
  .detail-group {
    padding: 10px;
  }
  
  .camera-items {
    max-height: 150px;
  }
  
  .camera-item {
    padding: 10px;
  }
  
  .camera-badges {
    flex-direction: row;
    flex-wrap: wrap;
  }
  
  .badge {
    font-size: 0.6rem;
    padding: 3px 6px;
  }
  
  .detail-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 5px;
  }
  
  .device-id {
    max-width: 100%;
  }
}

@media (max-width: 480px) {
  .camera-list h3,
  .current-device h3 {
    font-size: 1rem;
  }
  
  .camera-items {
    max-height: 120px;
  }
}

/* Copy All Info Section */
.copy-all-info-section {
  margin-top: 30px;
  padding: 20px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  text-align: center;
}

.btn-copy-all {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 12px 24px;
  font-size: 16px;
  font-weight: 600;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
}

.btn-copy-all:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.3);
}

.copy-notification {
  margin-top: 10px;
  padding: 8px 16px;
  border-radius: 6px;
  font-weight: 500;
  animation: fadeIn 0.3s ease;
}

.copy-notification.success {
  background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
  color: white;
}

.copy-notification.error {
  background: linear-gradient(135deg, #dc3545 0%, #c82333 100%);
  color: white;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}
</style> 