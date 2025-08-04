# 📸 Camera Web Demo

Một ứng dụng web demo chụp ảnh sử dụng VueJS, có thể hoạt động trên mobile browser.

## ✨ Tính năng

- 📱 Responsive design cho mobile và desktop
- 🎥 Truy cập camera thông qua Web API
- 📷 Chụp ảnh với chất lượng cao
- 🔄 Chuyển đổi giữa camera trước và sau
- 💾 Tải xuống ảnh đã chụp
- 🎨 Giao diện đẹp và hiện đại
- ⚡ Tối ưu hóa cho mobile browser

## 🚀 Cài đặt và chạy

### Yêu cầu
- Node.js (version 14 trở lên)
- npm hoặc yarn

### Cài đặt dependencies
```bash
npm install
```

### Chạy development server
```bash
npm run dev
```

Ứng dụng sẽ chạy tại `http://localhost:3000`

### Build cho production
```bash
npm run build
```

## 📱 Sử dụng trên Mobile

1. Mở trình duyệt trên điện thoại
2. Truy cập địa chỉ IP của máy tính (ví dụ: `http://192.168.1.100:3000`)
3. Cho phép quyền truy cập camera khi được yêu cầu
4. Sử dụng các nút để:
   - 🎥 Bật camera
   - 📷 Chụp ảnh
   - 🔄 Đổi camera (trước/sau)
   - 💾 Tải xuống ảnh

## 🔧 Cấu hình

### Để chạy trên mobile từ xa
Cập nhật `vite.config.js`:
```javascript
export default defineConfig({
  plugins: [vue()],
  server: {
    host: '0.0.0.0', // Cho phép truy cập từ mạng LAN
    port: 3000
  }
})
```

### Tìm IP address
```bash
# Trên Linux/Mac
ip addr show

# Trên Windows
ipconfig
```

## 🛠️ Công nghệ sử dụng

- **Vue.js 3** - Framework JavaScript
- **Vite** - Build tool và dev server
- **Web Media API** - Truy cập camera
- **Canvas API** - Xử lý ảnh
- **CSS3** - Styling và animations

## 📋 Lưu ý

- Cần HTTPS để hoạt động trên một số mobile browser
- Cho phép quyền truy cập camera khi được yêu cầu
- Một số tính năng có thể không hoạt động trên Safari iOS cũ

## 🎯 Tính năng chính

### Camera Controls
- **Bật Camera**: Khởi tạo stream camera
- **Chụp Ảnh**: Chụp frame hiện tại từ video stream
- **Đổi Camera**: Chuyển đổi giữa camera trước và sau

### Image Management
- **Xem Ảnh**: Hiển thị ảnh đã chụp
- **Chụp Lại**: Xóa ảnh hiện tại và chụp lại
- **Tải Xuống**: Tải ảnh về thiết bị

### UI/UX Features
- **Responsive Design**: Tối ưu cho mọi kích thước màn hình
- **Loading States**: Hiển thị trạng thái đang tải
- **Error Handling**: Xử lý lỗi và hiển thị thông báo
- **Modern UI**: Giao diện đẹp với gradient và animations

## 📄 License

MIT License 