// 全局变量
let rules = null;
const userAgent = navigator.userAgent;

// 操作系统徽章类名映射
const osBadgeClasses = {
    'Windows': 'windows',
    'Android': 'android',
    'iOS': 'ios',
    'macOS': 'macos',
    'Linux': 'linux',
    'Unknown': 'unknown'
};

// 页面加载时初始化
document.addEventListener('DOMContentLoaded', async () => {
    // 显示连接信息
    showConnectionInfo();
    
    // 显示User Agent
    document.getElementById('user-agent').textContent = userAgent;
    
    // 加载mobiles.yml文件
    await loadMobilesYml();
    
    // 自动检测设备
    detectCurrentDevice();
});

// 显示连接信息
function showConnectionInfo() {
    // const serverUrl = window.location.origin;
    // document.getElementById('server-url').textContent = serverUrl;
    // document.getElementById('mobile-url').textContent = serverUrl;
    
    // // 生成二维码
    // if (typeof QRCode !== 'undefined') {
    //     QRCode.toCanvas(document.getElementById('qr-canvas'), serverUrl, {
    //         width: 150,
    //         height: 150,
    //         margin: 1
    //     }, function (error) {
    //         if (error) console.error(error);
    //     });
    // }
}

// 加载mobiles.yml文件
async function loadMobilesYml() {
    try {
        const response = await fetch('mobiles.yml');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const yamlText = await response.text();
        rules = jsyaml.load(yamlText);
        
        document.getElementById('loading').style.display = 'none';
        document.getElementById('content').style.display = 'block';
        document.getElementById('vendor-count').textContent = Object.keys(rules).length;
        
    } catch (error) {
        document.getElementById('loading').style.display = 'none';
        document.getElementById('error-message').textContent = 
            `无法加载mobiles.yml文件: ${error.message}`;
        document.getElementById('error-box').style.display = 'block';
        console.error('加载失败:', error);
    }
}

// 检测操作系统和设备类型
function detectPlatform(uaString) {
    const ua = uaString.toLowerCase();
    
    if (ua.includes('windows')) {
        return { os: 'Windows', deviceType: 'desktop' };
    } else if (ua.includes('macintosh') || ua.includes('mac os')) {
        return { os: 'macOS', deviceType: 'desktop' };
    } else if (ua.includes('linux')) {
        return { os: 'Linux', deviceType: 'desktop' };
    } else if (ua.includes('android')) {
        return { os: 'Android', deviceType: 'mobile' };
    } else if (ua.includes('iphone') || ua.includes('ipad') || ua.includes('ipod')) {
        return { os: 'iOS', deviceType: 'mobile' };
    } else if (ua.includes('windows phone')) {
        return { os: 'Windows Phone', deviceType: 'mobile' };
    }
    
    return { os: 'Unknown', deviceType: 'unknown' };
}

// 检测浏览器类型
function detectBrowser(uaString) {
    const ua = uaString.toLowerCase();
    
    if (ua.includes('chrome') && !ua.includes('edg')) {
        return 'Chrome';
    } else if (ua.includes('firefox')) {
        return 'Firefox';
    } else if (ua.includes('safari') && !ua.includes('chrome')) {
        return 'Safari';
    } else if (ua.includes('edg')) {
        return 'Edge';
    } else if (ua.includes('opera') || ua.includes('opr')) {
        return 'Opera';
    } else if (ua.includes('trident') || ua.includes('msie')) {
        return 'Internet Explorer';
    }
    
    return 'Unknown';
}

// 设备检测函数
function detectDevice(uaString) {
    if (!rules) {
        return {
            vendor: '规则未加载',
            device: '未知',
            model: '未知',
            regex: '无匹配'
        };
    }
    
    let result = {
        vendor: '未知',
        device: '未知',
        model: '未知',
        regex: '无匹配'
    };
    
    // 遍历所有供应商
    for (const [vendor, vendorData] of Object.entries(rules)) {
        try {
            const vendorRegex = new RegExp(vendorData.regex, 'i');
            
            if (vendorRegex.test(uaString)) {
                result.vendor = vendor;
                result.device = vendorData.device || '未知';
                result.model = vendor;
                result.regex = vendorData.regex;
                
                // 检查是否有更具体的模型匹配
                if (vendorData.models && Array.isArray(vendorData.models)) {
                    for (const model of vendorData.models) {
                        try {
                            const modelRegex = new RegExp(model.regex, 'i');
                            if (modelRegex.test(uaString)) {
                                result.device = model.device || result.device;
                                
                                if (model.model) {
                                    const match = uaString.match(modelRegex);
                                    if (match && match.length > 1) {
                                        result.model = model.model.replace(/\$(\d+)/g, (_, index) => {
                                            return match[parseInt(index)] || '';
                                        });
                                    } else {
                                        result.model = model.model;
                                    }
                                }
                                result.regex = model.regex;
                                break;
                            }
                        } catch (e) {
                            console.error('模型正则表达式错误:', model.regex, e);
                        }
                    }
                }
                break;
            }
        } catch (e) {
            console.error('供应商正则表达式错误:', vendorData.regex, e);
        }
    }
    
    return result;
}

// 检测当前设备
function detectCurrentDevice() {
    if (!rules) return;
    
    const detectionResult = detectDevice(userAgent);
    const platformInfo = detectPlatform(userAgent);
    const browserInfo = detectBrowser(userAgent);
    
    updateDeviceInfo(detectionResult);
    updatePlatformInfo(platformInfo, browserInfo);
}

// 更新设备信息显示
function updateDeviceInfo(result) {
    document.getElementById('device-model').textContent = result.model;
    document.getElementById('device-category').textContent = result.device;
    document.getElementById('device-vendor').textContent = result.vendor;
}

// 更新平台信息显示
function updatePlatformInfo(platformInfo, browserInfo) {
    const osClass = osBadgeClasses[platformInfo.os] || 'unknown';
    const osBadge = `<span class="os-badge ${osClass}">${platformInfo.os}</span>`;
    
    document.getElementById('platform-os').innerHTML = osBadge;
    document.getElementById('platform-device').textContent = platformInfo.deviceType;
    document.getElementById('platform-browser').textContent = browserInfo;
    
    // 更新统计信息
    document.getElementById('os-type').textContent = platformInfo.os;
    document.getElementById('device-type').textContent = platformInfo.deviceType;
    document.getElementById('browser-type').textContent = browserInfo;
}

// 事件监听器
document.getElementById('reload-btn').addEventListener('click', () => {
    location.reload();
});

document.getElementById('export-btn').addEventListener('click', () => {
    const deviceInfo = {
        model: document.getElementById('device-model').textContent,
        vendor: document.getElementById('device-vendor').textContent,
        os: document.getElementById('os-type').textContent,
        browser: document.getElementById('browser-type').textContent,
        userAgent: userAgent,
        timestamp: new Date().toLocaleString()
    };
    
    const dataStr = JSON.stringify(deviceInfo, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileName = `device-info-${new Date().getTime()}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileName);
    linkElement.click();
});

document.getElementById('test-button').addEventListener('click', () => {
    const testUA = document.getElementById('ua-input').value || userAgent;
    const detectionResult = detectDevice(testUA);
    const platformInfo = detectPlatform(testUA);
    const browserInfo = detectBrowser(testUA);
    
    document.getElementById('matched-device').textContent = detectionResult.model;
    document.getElementById('matched-vendor').textContent = detectionResult.vendor;
    
    const osClass = osBadgeClasses[platformInfo.os] || 'unknown';
    const osBadge = `<span class="os-badge ${osClass}">${platformInfo.os}</span>`;
    
    document.getElementById('matched-os').innerHTML = osBadge;
    document.getElementById('matched-device-type').textContent = platformInfo.deviceType;
});

document.getElementById('sample-button').addEventListener('click', () => {
    const sampleUAs = [
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
        "Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Mobile/15E148 Safari/604.1",
        "Mozilla/5.0 (Linux; Android 10; SM-G981B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/80.0.3987.162 Mobile Safari/537.36",
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Safari/605.1.15"
    ];
    
    const randomUA = sampleUAs[Math.floor(Math.random() * sampleUAs.length)];
    document.getElementById('ua-input').value = randomUA;
});

document.getElementById('clear-button').addEventListener('click', () => {
    document.getElementById('ua-input').value = '';
});