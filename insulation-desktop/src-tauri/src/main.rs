#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::time::Duration;

use reqwest::{redirect::Policy, Certificate, Client};
use tauri::{ipc::Response, State};

const CATALOG_URL: &str = "https://172.20.10.3:8443/api/insulation-materials";

fn catalog_client() -> reqwest::Result<Client> {
    let proxy_ca = Certificate::from_pem(include_bytes!("../proxy-ca.crt"))?;
    Client::builder()
        .tls_built_in_root_certs(false)
        .add_root_certificate(proxy_ca)
        .cookie_store(true)
        .redirect(Policy::none())
        .connect_timeout(Duration::from_secs(8))
        .timeout(Duration::from_secs(20))
        .build()
}

async fn load_catalog(client: &Client, path: &str) -> Result<Vec<u8>, String> {
    let endpoint = path.split('?').next().unwrap_or_default();
    let mut segments = endpoint.strip_prefix('/').unwrap_or(endpoint).split('/');
    let material_id = segments.next().unwrap_or_default().parse::<u64>();
    let resource = segments.next();
    let valid_feed = endpoint == "/feed"
        || endpoint.strip_prefix("/feed/").is_some_and(|id| id.parse::<u64>().is_ok());
    let valid_path = path.starts_with('?')
        || valid_feed
        || (path.starts_with('/')
            && material_id.is_ok()
            && matches!(resource, None | Some("image" | "video"))
            && segments.next().is_none());
    if !valid_path {
        return Err("Неизвестный маршрут каталога".into());
    }

    let response = client
        .get(format!("{CATALOG_URL}{path}"))
        .send()
        .await
        .map_err(|error| format!("Не удалось подключиться к каталогу: {error}"))?;
    if !response.status().is_success() {
        return Err(format!("Сервер ответил с кодом {}", response.status().as_u16()));
    }
    response.bytes().await.map(|body| body.to_vec()).map_err(|error| error.to_string())
}

#[tauri::command]
async fn catalog_get(client: State<'_, Client>, path: String) -> Result<Response, String> {
    load_catalog(&client, &path).await.map(Response::new)
}

fn main() {
    tauri::Builder::default()
        .manage(catalog_client().expect("Не удалось настроить HTTPS для каталога"))
        .invoke_handler(tauri::generate_handler![catalog_get])
        .run(tauri::generate_context!())
        .expect("Не удалось запустить Теплощит");
}
