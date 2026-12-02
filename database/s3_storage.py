"""AWS S3 bucket storage helpers for MakeMyThali menu images, posters, and banners."""

import mimetypes
import os
import uuid
from typing import Dict, List, Optional, Tuple


def _s3_settings() -> Dict[str, str]:
    return {
        "access_key": (os.environ.get("AWS_ACCESS_KEY_ID") or "").strip(),
        "secret_key": (os.environ.get("AWS_SECRET_ACCESS_KEY") or "").strip(),
        "region": (os.environ.get("AWS_REGION") or "ap-south-1").strip(),
        "bucket": (os.environ.get("AWS_S3_BUCKET") or "").strip(),
        "base_url": (os.environ.get("AWS_S3_BASE_URL") or "").strip().rstrip("/"),
        "prefix": (os.environ.get("AWS_S3_PREFIX") or "makemythali").strip().strip("/"),
    }


def is_s3_configured() -> bool:
    """Return True when valid AWS S3 credentials, bucket, and boto3 are available."""
    cfg = _s3_settings()
    if not cfg["access_key"] or not cfg["secret_key"] or not cfg["bucket"]:
        return False
    if "your_aws_" in cfg["access_key"].lower() or "your_s3_" in cfg["bucket"].lower():
        return False
    try:
        import boto3  # noqa: F401
        return True
    except ImportError:
        return False


def _get_s3_client():
    import boto3

    cfg = _s3_settings()
    return boto3.client(
        "s3",
        aws_access_key_id=cfg["access_key"],
        aws_secret_access_key=cfg["secret_key"],
        region_name=cfg["region"],
    )


def build_s3_public_url(object_key: str) -> str:
    cfg = _s3_settings()
    clean_key = object_key.lstrip("/")
    if cfg["base_url"]:
        return f"{cfg['base_url']}/{clean_key}"
    return f"https://{cfg['bucket']}.s3.{cfg['region']}.amazonaws.com/{clean_key}"


def upload_bytes_to_s3(
    data: bytes,
    filename: str,
    folder: str = "menus",
    content_type: Optional[str] = None,
    use_unique_name: bool = True,
) -> Optional[str]:
    """Upload raw bytes to S3 and return public URL, or None if S3 is not configured."""
    if not is_s3_configured():
        return None

    cfg = _s3_settings()
    safe_name = os.path.basename(filename).replace(" ", "_")
    if use_unique_name:
        safe_name = f"{uuid.uuid4().hex[:10]}_{safe_name}"
    object_key = f"{cfg['prefix']}/{folder.strip('/')}/{safe_name}"

    if not content_type:
        content_type = mimetypes.guess_type(safe_name)[0] or "application/octet-stream"

    client = _get_s3_client()
    client.put_object(
        Bucket=cfg["bucket"],
        Key=object_key,
        Body=data,
        ContentType=content_type,
    )
    return build_s3_public_url(object_key)


def upload_local_file_to_s3(
    local_path: str,
    folder: str = "menus",
    use_unique_name: bool = False,
) -> Optional[str]:
    """Upload a local file on disk to S3 and return its public URL."""
    if not is_s3_configured() or not os.path.isfile(local_path):
        return None
    with open(local_path, "rb") as f:
        data = f.read()
    content_type = mimetypes.guess_type(local_path)[0] or "application/octet-stream"
    return upload_bytes_to_s3(
        data=data,
        filename=os.path.basename(local_path),
        folder=folder,
        content_type=content_type,
        use_unique_name=use_unique_name,
    )


def sync_project_assets_to_s3(
    project_root: str,
    frontend_dir: str,
    food_items: List[dict],
    thali_components: List[dict],
    home_config: dict,
) -> Dict[str, object]:
    """
    Upload all local menu images, thali component images, and posters/banners to S3
    and update their URLs in-place. Returns a summary dict.
    """
    if not is_s3_configured():
        return {
            "success": False,
            "s3_configured": False,
            "uploaded_count": 0,
            "message": "AWS S3 is not configured in .env (set AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_S3_BUCKET).",
        }

    uploaded: Dict[str, str] = {}

    def _resolve_local(url: str) -> Optional[str]:
        if not url or url.startswith("http://") or url.startswith("https://"):
            return None
        rel = url.lstrip("/")
        if rel.startswith("static/"):
            candidate = os.path.join(frontend_dir, rel)
            if os.path.isfile(candidate):
                return candidate
        candidate_root = os.path.join(project_root, rel)
        if os.path.isfile(candidate_root):
            return candidate_root
        return None

    def _sync_url(url: str, folder: str) -> Tuple[str, bool]:
        if url in uploaded:
            return uploaded[url], False
        local_path = _resolve_local(url)
        if not local_path:
            return url, False
        s3_url = upload_local_file_to_s3(local_path, folder=folder, use_unique_name=False)
        if s3_url:
            uploaded[url] = s3_url
            return s3_url, True
        return url, False

    count = 0
    for item in food_items:
        new_url, changed = _sync_url(item.get("image_url", ""), "menus")
        item["image_url"] = new_url
        if changed:
            count += 1

    for comp in thali_components:
        new_url, changed = _sync_url(comp.get("image_url", ""), "thali-components")
        comp["image_url"] = new_url
        if changed:
            count += 1

    # Sync posters/banners (lunch-banner.svg, dinner-banner.svg, custom poster_url)
    banner_defaults = {
        "lunch": "/static/images/lunch-banner.svg",
        "dinner": "/static/images/dinner-banner.svg",
    }
    banners = home_config.setdefault("banners", {})
    for meal, default_poster in banner_defaults.items():
        b = banners.setdefault(meal, {})
        poster = b.get("poster_url") or default_poster
        new_url, changed = _sync_url(poster, "posters")
        b["poster_url"] = new_url
        if changed:
            count += 1

    # Sync root food photos as well (daal.jpg, rice.jpg, roti.jpg, salad.jpg, papad.jpg, Aloo-Bhujia-Sabji-2-3.jpg)
    for fname in os.listdir(project_root):
        if fname.lower().endswith((".jpg", ".jpeg", ".png", ".webp", ".svg")):
            fpath = os.path.join(project_root, fname)
            if os.path.isfile(fpath) and f"/{fname}" not in uploaded:
                s3_url = upload_local_file_to_s3(fpath, folder="posters", use_unique_name=False)
                if s3_url:
                    uploaded[f"/{fname}"] = s3_url
                    count += 1

    return {
        "success": True,
        "s3_configured": True,
        "uploaded_count": count,
        "uploaded_map": uploaded,
        "message": f"Synced {count} asset(s) to S3 bucket.",
    }
