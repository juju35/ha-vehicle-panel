"""Vehicle Panel: a sidebar panel for your cars — range, trips, consumption, fuel prices, maintenance and lease."""

from __future__ import annotations

from pathlib import Path

from homeassistant.components import frontend
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.typing import ConfigType

from .const import BRANDS_URL, DOMAIN, I18N_URL, PANEL_PATH, PANEL_URL, SIGNAL_SETTINGS, VENDOR_URL
from .panel import async_register_commands, async_register_panel

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Serve the panel, its language files, its map library and the fuel brands' logos, and add its commands."""
    base = Path(__file__).parent / "frontend"
    await hass.http.async_register_static_paths(
        [
            StaticPathConfig(PANEL_URL, str(base / "vehicle-panel.js"), True),
            StaticPathConfig(I18N_URL, str(base / "i18n"), True),
            StaticPathConfig(VENDOR_URL, str(base / "vendor"), True),
            StaticPathConfig(BRANDS_URL, str(base / "brands"), True),
        ]
    )
    async_register_commands(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Add the panel to the sidebar, and tell the open ones when the settings change."""
    await async_register_panel(hass)
    entry.async_on_unload(entry.add_update_listener(_async_options_changed))
    return True


async def _async_options_changed(hass: HomeAssistant, entry: ConfigEntry) -> None:
    async_dispatcher_send(hass, SIGNAL_SETTINGS)


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Remove the panel from the sidebar."""
    frontend.async_remove_panel(hass, PANEL_PATH)
    return True
