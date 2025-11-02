import type { FhevmWindowType } from "../fhevmTypes";
import { SDK_CDN_URL } from "./constants";

type TraceType = (message?: unknown, ...optionalParams: unknown[]) => void;

export function isFhevmWindowType(
  window: Window,
  trace?: TraceType
): window is Window & FhevmWindowType {
  if (!("relayerSDK" in window)) {
    trace?.("[RelayerSDKLoader] window.relayerSDK not found");
    return false;
  }
  const relayerSDK = (window as Window & FhevmWindowType).relayerSDK;
  if (!relayerSDK) {
    trace?.("[RelayerSDKLoader] window.relayerSDK is null/undefined");
    return false;
  }
  if (typeof relayerSDK.initSDK !== "function") {
    trace?.("[RelayerSDKLoader] window.relayerSDK.initSDK is not a function");
    return false;
  }
  if (typeof relayerSDK.loadSDK !== "function") {
    trace?.("[RelayerSDKLoader] window.relayerSDK.loadSDK is not a function");
    return false;
  }
  return true;
}

export class RelayerSDKLoader {
  private _trace?: TraceType;

  constructor(options: { trace?: TraceType }) {
    this._trace = options.trace;
  }

  public isLoaded() {
    if (typeof window === "undefined") {
      throw new Error("RelayerSDKLoader: can only be used in the browser.");
    }
    return isFhevmWindowType(window, this._trace);
  }

  public load(): Promise<void> {
    this._trace?.("[RelayerSDKLoader] load...");
    if (typeof window === "undefined") {
      return Promise.reject(
        new Error("RelayerSDKLoader: can only be used in the browser.")
      );
    }

    if ("relayerSDK" in window && isFhevmWindowType(window, this._trace)) {
      return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
      const existingScript = document.querySelector(
        `script[src="${SDK_CDN_URL}"]`
      );
      if (existingScript) {
        if (!isFhevmWindowType(window, this._trace)) {
          reject(
            new Error(
              "RelayerSDKLoader: window object does not contain a valid relayerSDK object."
            )
          );
        }
        resolve();
        return;
      }

      const script = document.createElement("script");
      script.src = SDK_CDN_URL;
      script.type = "text/javascript";
      script.async = true;

      script.onload = () => {
        if (!isFhevmWindowType(window, this._trace)) {
          reject(
            new Error(
              `RelayerSDKLoader: Relayer SDK script has been successfully loaded from ${SDK_CDN_URL}, however, the window.relayerSDK object is invalid.`
            )
          );
        }
        resolve();
      };

      script.onerror = () => {
        reject(
          new Error(
            `RelayerSDKLoader: Failed to load Relayer SDK from ${SDK_CDN_URL}`
          )
        );
      };

      document.head.appendChild(script);
    });
  }
}

