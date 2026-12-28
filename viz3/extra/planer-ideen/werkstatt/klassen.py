# Garden classes of Open Images (labels CC BY 4.0) by theme; the number is how many photos of the training part are wanted at most
SZENE = """Garden Backyard Patio Yard Landscaping Courtyard Terrace Pergola Gazebo Porch Deck_(Building) Botanical_garden Water_feature Fish_pond Garden_buildings
Outdoor_furniture Walkway Lawn Cottage Hammock Outdoor_sofa Outdoor_table Outdoor_bench Outdoor_grill Swimming_pool Greenhouse Tree_house Swing_(Seat) Campfire Bonfire Bird_bath
Birdhouse Bird_feeder Flowerpot Shed Picket_fence Split-rail_fence Stone_wall Hedge Awning Canopy Picnic_table Rocking_chair Sunlounger Umbrella Lantern Paper_lantern Landscape_lighting
Christmas_lights Garden_gnome Lawn_ornament Rain_barrel Compost Trampoline Playground Playground_slide Sandpit Wheelbarrow Watering_can Garden_hose Fountain Pond Reflecting_pool Waterfall
Flagstone Cobblestone Gravel Pebble Brickwork Stairs Gate Balcony Beehive Barbecue_grill Masonry_oven Bench Sauna Hut Log_cabin Statue Sculpture Urn Topiary Bonsai Zen Japanese_architecture
Tent Wood-burning_stove Firewood Tree_stump Driftwood Rope_bridge Humpback_bridge Vineyard Wreath Table_Lamp Tealight Candle Dining_room Tablecloth Picnic Couch Kitchen Shower""".split()
PFLANZE = """Lavender_(Plant) Hydrangea Garden_roses Rose Sunflower Common_sunflower Tulip Daffodil Narcissus Iris_(Plant) Peony Dahlia Chrysanthemum Lilac_(Plant) Magnolia Rhododendron Azalea Wisteria
Fern Ostrich_fern Bamboo Ivy Common_ivy Pampas_grass Palm_tree Succulent_plant Cactus Agave Aloe Purple_coneflower Coneflower Black-eyed_susan Allium Crocus Snowdrop Poppy Cornflower
Geranium Petunia Pansy Marigold Zinnia Garden_cosmos Aster Daisy Oxeye_daisy Lily Daylily Water_lily_(Plant) Lotus_(Plant) Moss Maple Birch Oak Willow Cherry_blossom Olive Lemon_(plant) Orange
Fuchsia_(Plant) Clematis Foxglove Delphinium Lupin Bellflower Garden_phlox Hosta Begonia Hibiscus Bougainvillea Oleander Forsythia Buddleia Viburnum Camellia Gardenia Primrose Hyacinth Muscari
Anemone Buttercup_(Plant) Columbine Stonecrop Sedum Thyme Rosemary Basil Mint_(Plant) Sage Parsley Chives Tomato Lettuce Cabbage Pumpkin Squash_(Plant) Strawberry Raspberry Blueberry Currant
Apple Pear Plum Peach Fruit_tree Grapevine_family Wildflower Meadow Ornamental_plant Perennial_plant Groundcover Houseplant Shrub_(Plant) Evergreen Conifer Pine Fir Spruce Yew Holly
Rosa_canina Honeysuckle Jasmine Trumpet_vines Verbena Salvia Heather Chamomile Dandelion Ferns_and_horsetails Aquatic_plant Leaf_vegetable Herb Vegetable Flowering_dogwood Smoketree Crape_myrtle""".split()
ANDERES = """Living_room Bedroom Office Car Dog Cat Food Human_face Beach Mountain Street City Skyscraper Computer Book Clothing Aircraft Bird Horse Sports Concert Poster Text Screenshot Snow Night Sky
Bathroom Drink Jewellery Drawing Map Train Boat Road Forest River Lake Farm Field Building House Facade""".split()
name = lambda s: s.replace('_', ' ')
