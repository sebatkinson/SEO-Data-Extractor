// A simple object to store redirect data per tabId
const redirectMap = {};

// v1.3 - Badge Colors
const badgeColors = {
  green: '#16a34a',
  orange: '#f59e0b',
  red: '#dc2626'
};

// Listen for redirects BEFORE they happen
chrome.webRequest.onBeforeRedirect.addListener(
  (details) => {
    // Only track main_frame (page load), not AJAX, images, etc.
    if (details.type === 'main_frame') {
      const tabId = details.tabId;
      
      // If we don't have an entry for this tab yet, create one
      if (!redirectMap[tabId]) {
        redirectMap[tabId] = { redirects: [], finalStatus: null };
      }
      
      // Push the current redirect to the array
      redirectMap[tabId].redirects.push({
        statusCode: details.statusCode,
        url: details.url,
      });
    }
  },
  { urls: ['<all_urls>'] }
);

// Listen for the COMPLETED request
chrome.webRequest.onCompleted.addListener(
  (details) => {
    if (details.type === 'main_frame') {
      const tabId = details.tabId;
      const status = details.statusCode;
      const statusGroup = ('' + status)[0]; // get the first digit (e.g., '2' for 200)

      // If no redirect happened, create the object now
      if (!redirectMap[tabId]) {
        redirectMap[tabId] = { redirects: [], finalStatus: null };
      }
      
      // Store the final status code
      redirectMap[tabId].finalStatus = status;

      // --- SET BADGE ---
      chrome.action.setBadgeText({ text: '' + status, tabId: tabId });
      
      let badgeColor;
      if (statusGroup === '2') badgeColor = badgeColors.green;
      else if (statusGroup === '3') badgeColor = badgeColors.orange;
      else badgeColor = badgeColors.red; // 4xx and 5xx

      chrome.action.setBadgeBackgroundColor({ color: badgeColor, tabId: tabId });
    }
  },
  { urls: ['<all_urls>'] }
);

// Listen for a new navigation, which should clear the redirect map
chrome.webNavigation.onBeforeNavigate.addListener((details) => {
  if (details.frameId === 0) { // Main frame
    delete redirectMap[details.tabId];
    // Clear badge
    chrome.action.setBadgeText({ text: '', tabId: details.tabId });
  }
});


// Listen for the popup asking for redirect data
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "get_redirect_data") {
    // Return the stored redirect chain for this tab
    const data = redirectMap[request.tabId];
    if (data) {
      sendResponse(data);
    } else {
      // Provide a fallback if no data exists (e.g., popup opened on chrome:// page)
      sendResponse({ redirects: [], finalStatus: '000' });
    }
    return true; // Keep the message channel open for async response
  }
});