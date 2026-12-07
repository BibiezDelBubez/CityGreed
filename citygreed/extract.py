"""Estrazione dei dati dal gioco. Tutto resta in memoria: nessun file intermedio."""
from .scan_buildings import scan_components, scan_villas
from .scan_city import scan_street_labels, scan_zones
from .scan_geometry import scan_geometry
from .scan_tables import read_item_names_en, read_registry, read_tables
from .unity import Game


class GameData:
    """Tutto cio' che serve al disegno, letto dal gioco."""

    def __init__(self, data_dir):
        game = Game(data_dir)
        self.ref = read_registry(game)
        self.sizes, self.streets, self.zone_colors, self.names = read_tables(game)
        self.items_en = read_item_names_en(game)
        self.doors, self.components = scan_components(game)
        self.villas = scan_villas(game, {k for k in self.ref if k not in self.components})
        self.geometry = scan_geometry(game)
        self.labels = scan_street_labels(game)
        self.zones = scan_zones(game, self.zone_colors)
