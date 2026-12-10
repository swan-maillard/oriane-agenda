; Removes the Electron 1.0.0 install (per-user, electron-builder) before installing: same
; shortcut names, so it must run first. Its data in %APPDATA% is kept and read as is.
!define ELECTRON_UNINSTALL_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\0ff3d111-4240-55fd-92aa-3ccb92203083"

!macro NSIS_HOOK_PREINSTALL
  ReadRegStr $R0 HKCU "${ELECTRON_UNINSTALL_KEY}" "QuietUninstallString"
  ${If} $R0 != ""
    DetailPrint "Suppression de l'ancienne version"
    ExecWait '$R0 /KEEP_APP_DATA' $R1
    DeleteRegKey HKCU "${ELECTRON_UNINSTALL_KEY}"
  ${EndIf}
!macroend

; electron-updater runs this installer with `--updated /S --force-run`: start the app after.
!macro NSIS_HOOK_POSTINSTALL
  ClearErrors
  ${GetOptions} $CMDLINE "--force-run" $R0
  ${IfNot} ${Errors}
    Exec '"$INSTDIR\${MAINBINARYNAME}.exe"'
  ${EndIf}
!macroend
