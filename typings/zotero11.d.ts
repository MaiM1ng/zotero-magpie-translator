// Zotero 11 exposes async login operations beyond the bundled Gecko declarations.
interface nsILoginManager {
  removeLoginAsync(login: nsILoginInfo): Promise<void>;
  modifyLoginAsync(oldLogin: nsILoginInfo, next: nsILoginInfo): Promise<void>;
}
interface nsIXPCComponents_Classes {
  "@mozilla.org/widget/clipboardhelper;1": {
    getService(id: unknown): nsIClipboardHelper;
  };
  "@mozilla.org/login-manager/loginInfo;1": {
    createInstance(id: unknown): nsILoginInfo;
  };
}
interface nsILoginInfo {
  init(
    origin: string,
    formActionOrigin: null,
    httpRealm: string,
    username: string,
    password: string,
    usernameField: string,
    passwordField: string,
  ): void;
}
