; Per-user installer: no administrator rights. Build with Inno Setup 7.
; Paths are relative to this file. scripts\release.ps1 fills ..\dist first.
#ifndef AppVersion
  #define AppVersion "0.0.0"
#endif
#define AppName "OpenArtifact"
#define ProgId "OpenArtifact.Component"
#define Launcher "{app}\open-artifactw.exe"

[Setup]
AppId={{9DD6D1CB-CA7E-40E4-A3D7-59D45F7D7C81}
AppName={#AppName}
AppVersion={#AppVersion}
AppPublisher=OpenArtifact contributors
DefaultDirName={localappdata}\Programs\{#AppName}
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
SetupArchitecture=x64
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
ChangesAssociations=yes
ChangesEnvironment=yes
OutputDir=..\dist\installer
OutputBaseFilename={#AppName}-Setup-{#AppVersion}
SetupIconFile=..\assets\open-artifact.ico
UninstallDisplayIcon={app}\open-artifact.exe
Compression=lzma2
SolidCompression=yes
WizardStyle=modern

[Tasks]
Name: "contextmenu"; Description: "Add ""Open this artifact"" to the right-click menu"
Name: "addtopath"; Description: "Add open-artifact to my PATH"

[Files]
Source: "..\dist\open-artifact.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\dist\open-artifactw.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\dist\packs\claude\*"; DestDir: "{localappdata}\{#AppName}\packs\claude"; Flags: ignoreversion recursesubdirs createallsubdirs

[Registry]
; The file type and the "Open with" entry. Windows lets only the user pick the default app.
Root: HKCU; Subkey: "Software\Classes\{#ProgId}"; ValueType: string; ValueData: "React artifact"; Flags: uninsdeletekey
Root: HKCU; Subkey: "Software\Classes\{#ProgId}"; ValueType: string; ValueName: "FriendlyTypeName"; ValueData: "React artifact"
Root: HKCU; Subkey: "Software\Classes\{#ProgId}\DefaultIcon"; ValueType: string; ValueData: "{#Launcher},0"
Root: HKCU; Subkey: "Software\Classes\{#ProgId}\Application"; ValueType: string; ValueName: "ApplicationName"; ValueData: "{#AppName}"
Root: HKCU; Subkey: "Software\Classes\{#ProgId}\Application"; ValueType: string; ValueName: "ApplicationDescription"; ValueData: "Open single-file React artifacts in your browser"
Root: HKCU; Subkey: "Software\Classes\{#ProgId}\Application"; ValueType: string; ValueName: "ApplicationIcon"; ValueData: "{#Launcher},0"
Root: HKCU; Subkey: "Software\Classes\{#ProgId}\Application"; ValueType: string; ValueName: "ApplicationCompany"; ValueData: "OpenArtifact contributors"
Root: HKCU; Subkey: "Software\Classes\{#ProgId}\shell\open"; ValueType: string; ValueName: "FriendlyAppName"; ValueData: "{#AppName}"
Root: HKCU; Subkey: "Software\Classes\{#ProgId}\shell\open"; ValueType: string; ValueName: "Icon"; ValueData: "{#Launcher},0"
Root: HKCU; Subkey: "Software\Classes\{#ProgId}\shell\open\command"; ValueType: string; ValueData: """{#Launcher}"" ""%1"""

Root: HKCU; Subkey: "Software\Classes\Applications\open-artifactw.exe"; ValueType: string; ValueName: "FriendlyAppName"; ValueData: "{#AppName}"; Flags: uninsdeletekey
Root: HKCU; Subkey: "Software\Classes\Applications\open-artifactw.exe\DefaultIcon"; ValueType: string; ValueData: "{#Launcher},0"
Root: HKCU; Subkey: "Software\Classes\Applications\open-artifactw.exe\SupportedTypes"; ValueType: string; ValueName: ".jsx"; ValueData: ""
Root: HKCU; Subkey: "Software\Classes\Applications\open-artifactw.exe\SupportedTypes"; ValueType: string; ValueName: ".tsx"; ValueData: ""
Root: HKCU; Subkey: "Software\Classes\Applications\open-artifactw.exe\shell\open"; ValueType: string; ValueName: "FriendlyAppName"; ValueData: "{#AppName}"
Root: HKCU; Subkey: "Software\Classes\Applications\open-artifactw.exe\shell\open"; ValueType: string; ValueName: "Icon"; ValueData: "{#Launcher},0"
Root: HKCU; Subkey: "Software\Classes\Applications\open-artifactw.exe\shell\open\command"; ValueType: string; ValueData: """{#Launcher}"" ""%1"""

Root: HKCU; Subkey: "Software\Classes\.jsx\OpenWithProgids"; ValueType: string; ValueName: "{#ProgId}"; ValueData: ""; Flags: uninsdeletevalue
Root: HKCU; Subkey: "Software\Classes\.tsx\OpenWithProgids"; ValueType: string; ValueName: "{#ProgId}"; ValueData: ""; Flags: uninsdeletevalue

; Classic verbs. On Windows 11 they appear under "Show more options".
#dim Exts[2]
#define Exts[0] ".jsx"
#define Exts[1] ".tsx"
#define I
#sub AddVerbs
Root: HKCU; Subkey: "Software\Classes\SystemFileAssociations\{#Exts[I]}\shell\OpenArtifact"; ValueType: string; ValueName: "MUIVerb"; ValueData: "Open this artifact"; Tasks: contextmenu; Flags: uninsdeletekey
Root: HKCU; Subkey: "Software\Classes\SystemFileAssociations\{#Exts[I]}\shell\OpenArtifact"; ValueType: string; ValueName: "Icon"; ValueData: "{#Launcher},0"; Tasks: contextmenu
Root: HKCU; Subkey: "Software\Classes\SystemFileAssociations\{#Exts[I]}\shell\OpenArtifact\command"; ValueType: string; ValueData: """{#Launcher}"" ""%1"""; Tasks: contextmenu
Root: HKCU; Subkey: "Software\Classes\SystemFileAssociations\{#Exts[I]}\shell\ExportArtifact"; ValueType: string; ValueName: "MUIVerb"; ValueData: "Export artifact as HTML"; Tasks: contextmenu; Flags: uninsdeletekey
Root: HKCU; Subkey: "Software\Classes\SystemFileAssociations\{#Exts[I]}\shell\ExportArtifact"; ValueType: string; ValueName: "Icon"; ValueData: "{#Launcher},0"; Tasks: contextmenu
Root: HKCU; Subkey: "Software\Classes\SystemFileAssociations\{#Exts[I]}\shell\ExportArtifact\command"; ValueType: string; ValueData: """{#Launcher}"" --export ""%1"""; Tasks: contextmenu
#endsub
#for {I = 0; I < 2; I++} AddVerbs

[UninstallRun]
Filename: "{app}\open-artifact.exe"; Parameters: "daemon stop"; Flags: runhidden; RunOnceId: "StopDaemon"

[InstallDelete]
Type: filesandordirs; Name: "{localappdata}\{#AppName}\cache"
Type: filesandordirs; Name: "{localappdata}\{#AppName}\packs\claude\stage"

[UninstallDelete]
Type: filesandordirs; Name: "{localappdata}\{#AppName}"

[Code]
function PrepareToInstall(var NeedsRestart: Boolean): String;
var
  Code: Integer;
  Cli: String;
begin
  { Stop a running daemon so an upgrade can replace the executable. }
  Cli := ExpandConstant('{app}\open-artifact.exe');
  if FileExists(Cli) then
    Exec(Cli, 'daemon stop', '', SW_HIDE, ewWaitUntilTerminated, Code);
  Result := '';
end;

procedure AddToUserPath(Dir: String);
var
  Path: String;
begin
  if not RegQueryStringValue(HKCU, 'Environment', 'Path', Path) then
    Path := '';
  if Pos(';' + Uppercase(Dir) + ';', ';' + Uppercase(Path) + ';') > 0 then
    exit;
  if (Path <> '') and (Path[Length(Path)] <> ';') then
    Path := Path + ';';
  RegWriteExpandStringValue(HKCU, 'Environment', 'Path', Path + Dir);
end;

procedure RemoveFromUserPath(Dir: String);
var
  Path, Needle: String;
  P: Integer;
begin
  if not RegQueryStringValue(HKCU, 'Environment', 'Path', Path) then
    exit;
  Path := ';' + Path + ';';
  Needle := ';' + Uppercase(Dir) + ';';
  P := Pos(Needle, Uppercase(Path));
  if P = 0 then
    exit;
  Delete(Path, P, Length(Needle) - 1);
  RegWriteExpandStringValue(HKCU, 'Environment', 'Path', Copy(Path, 2, Length(Path) - 2));
end;

procedure CurStepChanged(CurStep: TSetupStep);
begin
  if (CurStep = ssPostInstall) and WizardIsTaskSelected('addtopath') then
    AddToUserPath(ExpandConstant('{app}'));
end;

procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
begin
  if CurUninstallStep = usPostUninstall then
    RemoveFromUserPath(ExpandConstant('{app}'));
end;
