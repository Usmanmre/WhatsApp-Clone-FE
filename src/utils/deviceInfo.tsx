export const getDeviceInfo = () => {
  const userAgent = navigator.userAgent;

  let platform = "Unknown";

  if (userAgent.includes("Windows")) platform = "Windows";
  else if (userAgent.includes("Mac")) platform = "macOS";
  else if (userAgent.includes("Linux")) platform = "Linux";
  else if (/Android/i.test(userAgent)) platform = "Android";
  else if (/iPhone|iPad|iPod/i.test(userAgent)) platform = "iOS";

  let browser = "Unknown";

  if (userAgent.includes("Edg/")) browser = "Edge";
  else if (userAgent.includes("Chrome/")) browser = "Chrome";
  else if (userAgent.includes("Firefox/")) browser = "Firefox";
  else if (userAgent.includes("Safari/")) browser = "Safari";

  return {
    deviceName: `${browser} on ${platform}`,
    platform,
    deviceType: "web",
  };
};
