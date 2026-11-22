# BIR QADAM — Windows: тесты и APK без платных GitHub Actions

Скрипты запускаются на вашем компьютере и не требуют банковской карты. Полученный Android APK предназначен **только для тестирования**, а не для публикации в Google Play.

## 1. Проверка сайта, админки и суперадминки

Нужны Node.js **22 LTS**, Git и доступ к приватному GitHub-репозиторию. Не используйте существующую рабочую копию с настройками Neon, создайте отдельную папку:

    git clone -b fix/admin-unified-access-market-media https://github.com/Sk1py-cmd/bir-qadam.git D:\bir-qadam-qa
    cd D:\bir-qadam-qa
    powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\test-platform-local.ps1

Тесты проверяют локальную Next.js-сборку, каталог услуг, роли региональных администраторов и Super Admin, фотографии партнёров, модерацию и реальные HTTP-запросы на **одноразовой тестовой PostgreSQL через PGlite**. Они не обращаются к рабочей базе Neon.

Быстрая проверка без долгой сборки:

    powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\test-platform-local.ps1 -Quick

Скрипт откажется запускаться при наличии файлов .env/.env.local в корне репозитория, apps/web или services/api и очистит унаследованные переменные доступа к внешним базам на время проверки. Никакие пароли или содержимое .env пересылать не нужно.

## 2. Подготовка Android Studio

- Установите Node.js 22 LTS.
- Установите Android Studio. В SDK Manager установите **Android 16 / API 36**, Android SDK Build-Tools и Platform-Tools.
- Установите **JDK 17**, переменную Windows JAVA_HOME направьте на каталог JDK 17, а не его папку bin.
- SDK обычно находится в папке %LOCALAPPDATA%\Android\Sdk. Если он в другом месте, настройте ANDROID_HOME.
- Откройте новое окно PowerShell.

Проверьте всё без сборки APK:

    cd D:\bir-qadam-qa
    powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\build-android-local.ps1 -CheckOnly

## 3. Первое тестовое APK без подключения к серверу

Для проверки **дизайна, навигации, первого входа и адаптивности** Android-приложения не нужен даже тестовый сайт. Используйте свежую папку без файлов .env/.env.local в корне или apps/mobile: они запрещены, чтобы не встроить случайно рабочие адреса и ключи. После установки Node.js, JDK и Android SDK:

    cd D:\bir-qadam-qa
    powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\build-android-local.ps1 -OfflinePreview

Это самая безопасная первая сборка: никакой адрес сайта или базы данных в приложение не вшивается, а партнёры и объявления отображают честное сообщение «каталог пока не подключён». Вход в админку и настоящие заявки в этом APK отключены. Файл появится в папке dist (см. ниже).

## 4. Собираем Android APK с тестовым API

Нужен **отдельный публичный HTTPS-стенд с синтетическими данными**, обслуживающий GET /api/market/partners?kind=service и отдающий JSON с полями data (массив) и has_more (boolean). Нельзя использовать защищённое Vercel SSO-превью или рабочую базу с личными данными. Не отключайте защиту на существующей копии с настоящими данными ради сборки.

Когда такой безопасный адрес будет создан, запускайте:

    powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\build-android-local.ps1 -StagingUrl "https://YOUR-PUBLIC-SYNTHETIC-TEST-DOMAIN"

Скрипт проверит Node/JDK/SDK и API, установит зависимости, выполнит Expo prebuild и Gradle assembleRelease. После успешной сборки файл появится здесь:

    D:\bir-qadam-qa\dist\bir-qadam-android-preview.apk

Выведется контрольная сумма SHA256. APK — **только для проверки на устройствах**: публикация в Google Play требует отдельной безопасной подписи и тестирования.

В репозитории есть скрипт сборки, но готовый APK **ещё не был собран и протестирован** на вашем Windows-компьютере.

## Если Android Gradle не находит index.js (Windows + Expo SDK 54)

Ошибка `Unable to resolve module ./index.js from D:\\bir-qadam-qa/.` возникает, когда Metro считает корнем npm-репозиторий вместо `apps/mobile`. Исправление проекта хранится в `apps/mobile/metro.config.js`: корень Metro зафиксирован на самом приложении. Не создавайте вручную `index.js` в корне монорепозитория и не изменяйте сгенерированные Gradle-файлы: обновление из GitHub должно сохранять исправление.

Чтобы проверить JavaScript **до** длительной сборки Gradle:

```powershell
cd D:\bir-qadam-qa
git pull --ff-only origin fix/admin-unified-access-market-media
cd apps\mobile
npx.cmd --no-install expo export:embed --platform android --dev false --entry-file index.js --bundle-output ".expo/bq-android-preflight/index.android.bundle" --assets-dest ".expo/bq-android-preflight"
```

Если команда завершилась без ошибки Metro, вернитесь в корень репозитория и запустите `build-android-local.ps1 -OfflinePreview`. Скрипт теперь сам выполняет такую же `export:embed`-проверку до запуска Gradle.

Если `git pull` блокируется локальными изменениями, **не удаляйте и не перезаписывайте** их — сначала проверьте `git status --short` и сохраните изменения. Если Metro опять сообщает об ошибке, передайте именно первые строки с `Unable to resolve`, а не только заключительное `Gradle FAILED`.

## 5. iOS

Для полноценного iPhone/iPad-приложения понадобится Mac с Xcode или отдельно настроенная облачная macOS-среда. Windows-скрипт не создаёт IPA. Код iOS в Expo существует, но нативная сборка и установка на устройства пока не проверены.

## 6. Перед публичным запуском

Рабочая база Neon содержит 21 из 29 новых миграций. Не запускайте производственные миграции и не включайте заказы или платежи до проверки восстановления и авторизации. Подробный план находится в docs/releases/launch-gates-2026-11-21.md.

Документация:
- https://docs.expo.dev/guides/local-app-production/
- https://docs.expo.dev/build-reference/apk/
- https://docs.expo.dev/get-started/set-up-your-environment/
