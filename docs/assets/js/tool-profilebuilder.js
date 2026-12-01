(function(){

/* ////////////////////////////////////////////////// */

$( document ).ready( function ( )
{
    var preview = $.Deferred( );
    var ready = $.Deferred( );
    Tool_Profilebuilder( preview, ready );

    $( '[data-toggle="tooltip"]' ).tooltip( {
        container : $( '#popup-update' ),
        boundary : 'viewport',
        trigger : 'hover focus',
        placement : 'top',
        fallbackPlacement : [ 'top' ],
    } );

    var form = $( '#tool_profilebuilder_form_default' );
    var status = $( '#profilebuilder-loading' );
    $( '#popup-info' ).insertAfter( status );
    var spinner = status.html( );
    var url = form.attr( 'data-profile-catalog' );

    function initialize_pickers ( )
    {
        var pickers = form.find( '.is-selectpicker' );
        var remaining = pickers.length;
        pickers.one( 'loaded.bs.select', function ( )
        {
            if ( --remaining ) return;
            preview.done( function ( )
            {
                status.remove( );
                $( '.loaded-b' ).removeClass( 'd-none' );
                ready.resolve( );
            } );
        } );
        // The default sanitizer lets thumbnails load as soon as the virtual rows are rendered.
        pickers.selectpicker( { lazyVirtualRows : true } );
        var star_skin = form.find( '[data-picker="starskin"]' );
        star_skin.siblings( '.dropdown-toggle' ).attr( 'aria-describedby', star_skin.attr( 'aria-labelledby' ) );
    }

    if ( ! url )
    {
        initialize_pickers( );
        return;
    }

    async function load_catalog ( )
    {
        status.html( spinner );
        try
        {
            var response = await fetch( url );
            if ( ! response.ok ) throw new Error( 'Profile choices unavailable' );
            var catalog = await response.json( );
            if ( catalog && typeof catalog.starskin === 'undefined' ) catalog.starskin = [];
            var pickers = form.find( '[data-picker]' ).toArray( );
            if ( ! catalog || ! pickers.every( function ( select ) { return Array.isArray( catalog[select.dataset.picker] ); } ) )
                throw new Error( 'Profile choices missing' );
        }
        catch ( error )
        {
            var retry = $( '<button type="button" class="btn btn-link p-0">Retry</button>' );
            retry.one( 'click', load_catalog );
            status.text( 'Could not load profile choices. ' ).append( retry );
            return;
        }

        pickers.forEach( function ( select ) { Tool_Profilebuilder_fill_picker( select, catalog[select.dataset.picker] ); } );
        initialize_pickers( );
    }

    load_catalog( );
} );

/* ////////////////////////////////////////////////// */

function Tool_Profilebuilder_fill_picker ( select, choices )
{
    var kind = select.dataset.picker;
    var fragment = document.createDocumentFragment( );
    var label = document.createElement( 'span' );
    var icon = document.createElement( 'span' );
    var host = 'https://profile.platocdn.com/';
    icon.className = 'icon';
    icon.textContent = '\uf45c';

    for ( var [ name, asset, tokens, preview, flag, detail ] of choices )
    {
        var option = new Option( name, kind === 'platoidcolor' ? asset : host + asset );
        label.textContent = name;
        var text = label.innerHTML;

        if ( kind === 'platoidcolor' )
        {
            icon.style.color = '';
            icon.style.color = asset;
            option.dataset.content = icon.outerHTML + ' ' + text;
        }
        else
        {
            var preview_url = host + preview;
            label.textContent = preview_url;
            var image = '<img loading="lazy" alt="" src="' + label.innerHTML.replace( /"/g, '&quot;' ) + '">';
            option.dataset.tokens = tokens;
            option.dataset[kind] = kind === 'badge' ? preview_url : option.value;
            if ( kind === 'frame' ) option.dataset.frameLayer = detail;
            if ( kind === 'chat' )
            {
                option.dataset.chatColor = detail;
                option.dataset.chatbadge = preview_url;
            }
            var badge = flag === 'New' || flag === 'Disc'
                ? ' <span class="badge badge-pill badge-cat">' + flag + '</span>'
                : '';
            option.dataset.content = image + badge + ' ' + text;
        }

        fragment.append( option );
    }

    select.append( fragment );
}

/* ////////////////////////////////////////////////// */

var theme_ref =
{
    'theme.picture.default' :
    {
        'light' : '/docs/assets/images/profilebuilder/picture/default-light.png',
        'dark'  : '/docs/assets/images/profilebuilder/picture/default-dark.png',
    },
    'theme.banner.default' :
    {
        'light' : '/docs/assets/images/profilebuilder/banner/iap_banner_default_light.png',
        'dark'  : '/docs/assets/images/profilebuilder/banner/iap_banner_default_dark.png',
    },
    'theme.chat.default' :
    {
        'light' : '/docs/assets/images/profilebuilder/chat/iap_greybubble_asset.png',
        'dark'  : '/docs/assets/images/profilebuilder/chat/iap_darkbubble_asset.png',
    },
    'theme.chat_color.default' :
    {
        'light' : '#343A40',
        'dark'  : '#CBC5BF',
    },
};

function theme_val ( val, theme = util_theme )
{
    if ( val in theme_ref ) val = theme_ref[val][theme] || theme_ref[val]['light'];
    return val;
}

var Tool_Profilebuilder_render = 0;
var Tool_Profilebuilder_refresh_theme;

/* ////////////////////////////////////////////////// */

function Tool_Profilebuilder ( deferred, ready )
{
    var default_picture = 'theme.picture.default';
    var picture_source;
    
    //
    
    Tool_Profilebuilder_canvas
    (
        deferred,
        $( '#tool_profilebuilder_canvas_default' ),
        default_picture,
        'Platopedia',
        'theme.platoidcolor.default',
        'Platopedia.com/profilebuilder',
        'theme.banner.default',
        undefined,
        undefined,
        'theme.chat.default',
        'theme.chat_color.default',
        undefined,
        undefined,
        undefined,
        0,
    );
    
    // cropper
    
    var cropper_default = Util_Cropper
    (
        {
            'element' : $( '#tool_profilebuilder_form_default_field_picture_media_preview img' ),
        }
    );
    
    // canvas
    
    var canvas_default = $( '#tool_profilebuilder_canvas_default' );
    
    // modal
    
    var modal_default = $( '#popup-update' );

    function refresh_editor_theme ( )
    {
        var banner = theme_val( form_default_field_banner_input_default.value( ) );
        if ( form_default_field_banner_media_preview.value( ) !== banner )
            form_default_field_banner_media_preview.value( banner );
        var chat = theme_val( form_default_field_chat_input_default.value( ) );
        if ( form_default_field_chat_media_preview.value( ) !== chat )
            form_default_field_chat_media_preview.value( chat );
    }

    modal_default.on( 'show.bs.modal', function ( )
    {
        refresh_editor_theme( );
        if ( picture_source !== default_picture ) return;
        var picture = theme_val( picture_source );
        if ( form_default_field_picture_media_preview.value( ) !== picture )
            form_default_field_picture_media_preview.value( picture );
    } );
    
    modal_default.on
    (
        'shown.bs.modal',
        function ( event )
        {
            ready.done( function ( )
            {
                if ( ! modal_default.hasClass( 'show' ) ) return;
                cropper_default.create( );
                $( '#tool_profilebuilder_form_default_button_apply .loader' ).removeClass( 'd-inline-flex' ).addClass( 'd-none' );
            } );
        }
    );
    
    modal_default.on
    (
        'hidden.bs.modal',
        function ( event )
        {
            cropper_default.datacurr( );
            cropper_default.destroy( );
            
            $( '#tool_profilebuilder_form_default_button_apply .loader' ).removeClass( 'd-inline-flex' ).addClass( 'd-none' );
        }
    );
    
    // form picture
    
    var form_default_field_picture_button_reset = Util_Element_Button_Default
    (
        {
            'element'  : $( '#tool_profilebuilder_form_default_field_picture_button_reset' ),
            'callback' :
            {
                'click' : function ( event )
                {
                    _util_popup_confirm
                    (
                        'Do you want to reset your picture?',
                        function ( )
                        {
                            cropper_default.reset( );
                        },
                    );
                },
            },
        }
    );
    
    var form_default_field_picture_button_rotateleft = Util_Element_Button_Default
    (
        {
            'element'  : $( '#tool_profilebuilder_form_default_field_picture_button_rotateleft' ),
            'callback' :
            {
                'click' : function ( event )
                {
                    cropper_default.rotate( -5 );
                },
            },
        }
    );
    
    var form_default_field_picture_button_rotateright = Util_Element_Button_Default
    (
        {
            'element'  : $( '#tool_profilebuilder_form_default_field_picture_button_rotateright' ),
            'callback' :
            {
                'click' : function ( event )
                {
                    cropper_default.rotate( 5 );
                },
            },
        }
    );
    
    var form_default_field_picture_button_fliphorizontal = Util_Element_Button_Default
    (
        {
            'element'  : $( '#tool_profilebuilder_form_default_field_picture_button_fliphorizontal' ),
            'callback' :
            {
                'click' : function ( event )
                {
                    cropper_default.fliphori( );
                },
            },
        }
    );
    
    var form_default_field_picture_button_flipvertical = Util_Element_Button_Default
    (
        {
            'element'  : $( '#tool_profilebuilder_form_default_field_picture_button_flipvertical' ),
            'callback' :
            {
                'click' : function ( event )
                {
                    cropper_default.flipvert( );
                },
            },
        }
    );
    
    var form_default_field_picture_button_edit = Util_Element_Button_Toggle
    (
        {
            'element'  : $( '#tool_profilebuilder_form_default_field_picture_button_edit' ),
            'callback' :
            {
                'init on' : function ( event )
                {
                    cropper_default.oper( );
                    
                    form_default_field_picture_button_reset         .oper( );
                    form_default_field_picture_button_rotateleft    .oper( );
                    form_default_field_picture_button_rotateright   .oper( );
                    form_default_field_picture_button_fliphorizontal.oper( );
                    form_default_field_picture_button_flipvertical  .oper( );
                },
                'off' : function ( event )
                {
                    cropper_default.unoper( );
                    
                    form_default_field_picture_button_reset         .unoper( );
                    form_default_field_picture_button_rotateleft    .unoper( );
                    form_default_field_picture_button_rotateright   .unoper( );
                    form_default_field_picture_button_fliphorizontal.unoper( );
                    form_default_field_picture_button_flipvertical  .unoper( );
                },
            },
        }
    );
    
    var form_default_field_picture_media_preview = Util_Element_Media_Image
    (
        {
            'element'  : $( '#tool_profilebuilder_form_default_field_picture_media_preview' ),
            'callback' :
            {
                'loaded' : function ( event )
                {
                    cropper_default.datanull( );
                    cropper_default.destroycreate( );
                },
            },
        }
    );
    
    var form_default_field_picture_input_default = Util_Element_Input_File
    (
        {
            'element'  : $( '#tool_profilebuilder_form_default_field_picture_input_default' ),
            'validate' : function ( value, file ) { return file.type.match( /^image\// ) && file.byte < 10485760 },
            'callback' :
            {
                'loaded' : function ( event, url )
                {
                    form_default_field_picture_button_edit.on( false );
                    
                    picture_source = url;
                    
                    form_default_field_picture_media_preview.value( theme_val( picture_source ) );
                },
            },
        }
    );
    
    Util_Element_Button_Default
    (
        {
            'element'  : $( '#tool_profilebuilder_form_default_field_picture_button_upload' ),
            'callback' :
            {
                'click' : function ( event )
                {
                    form_default_field_picture_input_default.eventexecute( 'click' );
                },
            },
        }
    );
    
    Util_Element_Button_Default
    (
        {
            'element'  : $( '#tool_profilebuilder_form_default_field_picture_button_download' ),
            'callback' :
            {
                'click' : function ( event )
                {
                    var picture_element = cropper_default.canvascirc( 1000, 1000 );
                    if ( ! picture_element ) return;
                    var picture_url = picture_element.toDataURL( 'image/png' );
                    var picture_name = 'profilebuilder_' + Date.now( ) + '.png';
                    _util_download( picture_url, picture_name );
                },
            },
        }
    );
    
    // form platoid
    
    var form_default_field_platoid_input_default = Util_Element_Input_Default
    (
        {
            'element'  : $( '#tool_profilebuilder_form_default_field_platoid_input_default' ),
            'rebuild'  : false,
            'validate' : function ( value ) { return new RegExp( '^[A-Z0-9_]{3,12}$', 'i' ).test( value ) },
            'callback' :
            {
                'focus' : function ( event )
                {
                    var that = event.data.that;
                    if ( that.value( ) == that.valuedefault ) that.clear( );
                },
            },
        }
    );
    
    // form platoidcolor
    
    var form_default_field_platoidcolor_input_default = Util_Element_Input_Menu
    (
        {
            'element' : $( '#tool_profilebuilder_form_default_field_platoidcolor_input_default' ),
        }
    );
    
    Util_Element_Button_Default
    (
        {
            'element'  : $( '#tool_profilebuilder_form_default_field_platoidcolor_button_random' ),
            'callback' :
            {
                'click' : function ( event )
                {
                    form_default_field_platoidcolor_input_default.value( form_default_field_platoidcolor_input_default.valuebyrand( ) );
                },
            },
        }
    );
    
    // form bio
    
    var form_default_field_bio_input_default = Util_Element_Input_Default
    (
        {
            'element'  : $( '#tool_profilebuilder_form_default_field_bio_input_default' ),
            'rebuild'  : false,
            'validate' : function ( value ) { return new RegExp( 'platopedia', 'i' ).test( value ) },
        }
    );
    
    // form banner
    
    var form_default_field_banner_media_preview = Util_Element_Media_Image
    (
        {
            'element' : $( '#tool_profilebuilder_form_default_field_banner_media_preview' ),
        }
    );
    
    var form_default_field_banner_input_default = Util_Element_Input_Menu
    (
        {
            'element'  : $( '#tool_profilebuilder_form_default_field_banner_input_default' ),
            'callback' :
            {
                'init change' : function ( event )
                {
                    var that = event.data.that;
                    var banner = theme_val( that.value( ) );
                    form_default_field_banner_media_preview.value( banner );
                },
            },
        }
    );
    
    Util_Element_Button_Default
    (
        {
            'element'  : $( '#tool_profilebuilder_form_default_field_banner_button_random' ),
            'callback' :
            {
                'click' : function ( event )
                {
                    form_default_field_banner_input_default.value( form_default_field_banner_input_default.valuebyrand( ) );
                },
            },
        }
    );
    
    // form frame
    
    var form_default_field_frame_media_preview = Util_Element_Media_Image
    (
        {
            'element' : $( '#tool_profilebuilder_form_default_field_frame_media_preview' ),
        }
    );
    
    var form_default_field_frame_input_default = Util_Element_Input_Menu
    (
        {
            'element'  : $( '#tool_profilebuilder_form_default_field_frame_input_default' ),
            'callback' :
            {
                'init change' : function ( event )
                {
                    var that = event.data.that;
                    var frame = that.value( );
                    form_default_field_frame_media_preview.value( frame );
                },
            },
        }
    );
    
    Util_Element_Button_Default
    (
        {
            'element'  : $( '#tool_profilebuilder_form_default_field_frame_button_random' ),
            'callback' :
            {
                'click' : function ( event )
                {
                    form_default_field_frame_input_default.value( form_default_field_frame_input_default.valuebyrand( ) );
                },
            },
        }
    );
    
    // form chat
    
    var preload_chatbadge = null;
    
    var form_default_field_chat_media_preview = Util_Element_Media_Image
    (
        {
            'element'  : $( '#tool_profilebuilder_form_default_field_chat_media_preview' ),
            'callback' : 
            {
                'loaded' : function ( event, url )
                {
                    var that = event.data.that;
                    Tool_Profilebuilder_canvaschat( undefined, that.element.children( ).last( ), url, 400, 100 );
                },
            },
        }
    );
    
    var form_default_field_chat_input_default = Util_Element_Input_Menu
    (
        {
            'element'  : $( '#tool_profilebuilder_form_default_field_chat_input_default' ),
            'callback' :
            {
                'init change' : function ( event )
                {
                    var that = event.data.that;
                    var chat = theme_val( that.value( ) );
                    form_default_field_chat_media_preview.value( chat );                    
                    preload_chatbadge = new Image( ); preload_chatbadge.src = that.item( ).datab( 'chatbadge' );
                },
            },
        }
    );
    
    Util_Element_Button_Default
    (
        {
            'element'  : $( '#tool_profilebuilder_form_default_field_chat_button_random' ),
            'callback' :
            {
                'click' : function ( event )
                {
                    form_default_field_chat_input_default.value( form_default_field_chat_input_default.valuebyrand( ) );
                },
            },
        }
    );
    
    // form badge
    
    var preload_badge = null;
    
    var form_default_field_badge_media_preview = Util_Element_Media_Image
    (
        {
            'element' : $( '#tool_profilebuilder_form_default_field_badge_media_preview' ),
        }
    );
    
    var form_default_field_badge_input_default = Util_Element_Input_Menu
    (
        {
            'element'  : $( '#tool_profilebuilder_form_default_field_badge_input_default' ),
            'callback' :
            {
                'init change' : function ( event )
                {
                    var that = event.data.that;
                    var badge = that.value( );
                    form_default_field_badge_media_preview.value( badge );                    
                    preload_badge = new Image( ); preload_badge.src = that.item( ).datab( 'badge' );
                },
            },
        }
    );
    
    Util_Element_Button_Default
    (
        {
            'element'  : $( '#tool_profilebuilder_form_default_field_badge_button_random' ),
            'callback' :
            {
                'click' : function ( event )
                {
                    form_default_field_badge_input_default.value( form_default_field_badge_input_default.valuebyrand( ) );
                },
            },
        }
    );
    
    // form starbadge
    
    var form_default_field_starbadge_input_default = Util_Element_Input_Radiocheck(
        { element : $( '#tool_profilebuilder_form_default_field_starbadge_input_default' ) }
    );
    
    var star_skin = $( '#tool_profilebuilder_form_default_field_starskin_input_default' );
    var star_skin_menu = star_skin.length ? Util_Element_Input_Menu( { element : star_skin } ) : null;

    // form reset
    
    var form_default_button_reset = Util_Element_Button_Default
    (
        {
            'element'  : $( '#tool_profilebuilder_form_default_button_reset' ),
            'callback' :
            {
                'click' : function ( event )
                {
                    var that = event.data.that;
                    
                    _util_popup_confirm
                    (
                        'Do you want to reset your profile?',
                        function ( )
                        {
                            form_default_field_picture_input_default     .reset( );
                            form_default_field_platoid_input_default     .reset( );
                            form_default_field_platoidcolor_input_default.reset( );
                            form_default_field_bio_input_default         .reset( );
                            form_default_field_banner_input_default      .reset( );
                            form_default_field_frame_input_default       .reset( );
                            form_default_field_chat_input_default        .reset( );
                            form_default_field_badge_input_default       .reset( );
                            form_default_field_starbadge_input_default   .reset( );
                            if ( star_skin_menu ) star_skin_menu.reset( );
                            
                            var valid = Tool_Profilebuilder_valid
                            (
                                form_default_field_picture_input_default,
                                form_default_field_platoid_input_default,
                                form_default_field_bio_input_default,
                            );
                            
                            modal_default.modal( 'show' );
                            modal_default.animate( { scrollTop : 0 }, 0 );
                        },
                    );
                },
            },
        }
    );
    
    // form apply
    
    var form_default_button_apply = Util_Element_Button_Default
    (
        {
            'element'  : $( '#tool_profilebuilder_form_default_button_apply' ),
            'callback' :
            {
              //'init click' : function ( event )
                'click' : function ( event )
                {
                    var that = event.data.that;
                    
                    _util_popup_null
                    (
                        'Do you want to apply your profile?',
                        function ( )
                        {
                            var valid = Tool_Profilebuilder_valid
                            (
                                form_default_field_picture_input_default,
                                form_default_field_platoid_input_default,
                                form_default_field_bio_input_default,
                            );
                            
                            if ( ! valid )
                            {
                                modal_default.modal( 'show' );
                                modal_default.animate( { scrollTop : 0 }, 0 );
                                return;
                            }
                            
                            that.element.find( '.loader' ).removeClass( 'd-none' ).addClass( 'd-inline-flex' );
                            
                            setTimeout
                            (
                                function ( )
                                {
                                    if ( ! cropper_default.objready ) return;
                                    var picture = picture_source;
                                    if ( picture === default_picture )
                                    {
                                        var crop = cropper_default.obj.getData( true );
                                        var image = cropper_default.obj.getImageData( );
                                        if ( crop.x || crop.y || crop.rotate || crop.scaleX !== 1 || crop.scaleY !== 1 ||
                                            crop.width !== image.naturalWidth || crop.height !== image.naturalHeight )
                                            picture = null;
                                    }
                                    if ( picture !== default_picture )
                                    {
                                        var picture_element = cropper_default.canvascirc( 1000, 1000 );
                                        if ( ! picture_element ) return;
                                        picture = picture_element.toDataURL( 'image/png' );
                                    }
                                    
                                    var platoid      = form_default_field_platoid_input_default     .value( );
                                    var platoidcolor = form_default_field_platoidcolor_input_default.value( );
                                    var bio          = form_default_field_bio_input_default         .value( );
                                    var banner       = form_default_field_banner_input_default      .item( ).datab( 'banner' );
                                    var frame        = form_default_field_frame_input_default       .item( ).datab( 'frame' );
                                    var frame_layer  = form_default_field_frame_input_default       .item( ).datab( 'frame-layer' );
                                    var chat         = form_default_field_chat_input_default        .item( ).datab( 'chat' );
                                    var chat_color   = form_default_field_chat_input_default        .item( ).datab( 'chat-color' );
                                    var chatbadge    = form_default_field_chat_input_default        .item( ).datab( 'chatbadge' );
                                    var badge        = form_default_field_badge_input_default       .item( ).datab( 'badge' );
                                    var starbadge    = ( star_skin_menu && star_skin_menu.value( ) ) ||
                                        form_default_field_starbadge_input_default.element.datab( 'starbadge' );
                                    var starbadge_n  = form_default_field_starbadge_input_default   .value( );
                                    
                                    Tool_Profilebuilder_canvas
                                    (
                                        undefined,
                                        canvas_default,
                                        picture,
                                        platoid,
                                        platoidcolor,
                                        bio,
                                        banner,
                                        frame,
                                        frame_layer,
                                        chat,
                                        chat_color,
                                        chatbadge,
                                        badge,
                                        starbadge,
                                        starbadge_n,
                                    );
                                    
                                  //that.element.find( '.loader' ).removeClass( 'd-inline-flex' ).addClass( 'd-none' );
                                    
                                    modal_default.modal( 'hide' );
                                },
                                0
                            );
                        },
                    );
                },
            },
        }
    );
    
    //
    
    var cb_util_theme_out = function ( )
    {
        if ( modal_default.hasClass( 'show' ) ) refresh_editor_theme( );
        if ( Tool_Profilebuilder_refresh_theme ) Tool_Profilebuilder_refresh_theme( );
    };
    
    $( document ).on( 'util_theme_out', cb_util_theme_out );
}

function Tool_Profilebuilder_valid ( picture, platoid, bio )
{
    var valid_platoid = platoid.validate( );
    var valid_bio     = bio    .validate( );
    var valid         = valid_platoid && valid_bio;
    
    picture.element.removeClass( 'is-invalid' ); // quickfix
    
    return valid;
}

function Tool_Profilebuilder_canvas ( deferred, canvas, picture, platoid, platoidcolor, bio, banner, frame, frame_layer, chat, chat_color, chatbadge, badge, starbadge, starbadge_n )
{
    var render = ++Tool_Profilebuilder_render;
    var theme = util_theme;
    
    if ( canvas instanceof jQuery ) canvas = canvas.get( 0 );
    
    var picture_deferred = $.Deferred( );
    var picture_element = document.createElement( 'img' );
    picture_element.id = 'tool_profilebuilder_canvas_default_element_picture';
    if ( picture === 'theme.picture.default' )
        picture_element.dataset.pictureTheme = theme === 'dark' ? 'dark' : 'light';
    picture_element.onerror = function ( ) { picture_deferred.resolve( ) };
    picture_element.onload  = function ( ) { picture_deferred.resolve( ) };
    picture_element.src = theme_val( picture, theme ) || 'data:,';
    
    var platoid_element = document.createElement( 'span' );
    platoid_element.setAttribute( 'id', 'tool_profilebuilder_canvas_default_element_platoid' );
    if ( platoidcolor !== 'theme.platoidcolor.default' ) platoid_element.style.color = platoidcolor;
    platoid_element.innerHTML = platoid;
    
    var bio_element = document.createElement( 'span' );
    bio_element.setAttribute( 'id', 'tool_profilebuilder_canvas_default_element_bio' );
    var themed_chat = chat === 'theme.chat.default';
    if ( themed_chat || chat_color !== 'theme.chat_color.default' )
        bio_element.style.color = theme_val( chat_color, theme );
    bio_element.innerHTML = bio;
    
    var banner_deferred = $.Deferred( );
    var banner_element = document.createElement( 'img' );
    banner_element.setAttribute( 'id', 'tool_profilebuilder_canvas_default_element_banner' );
    banner_element.onerror = function ( ) { banner_deferred.resolve( ) };
    banner_element.onload  = function ( ) { banner_deferred.resolve( ) };
    banner_element.src = theme_val( banner, theme ) || 'data:,';
    
    var frame_deferred = $.Deferred( );
    var frame_element = document.createElement( 'img' );
    if ( typeof frame === 'undefined' ) frame_element.style.display = 'none';
    frame_element.setAttribute( 'id', 'tool_profilebuilder_canvas_default_element_frame' );
    frame_element.setAttribute( 'class', frame_layer );
    frame_element.onerror = function ( ) { frame_deferred.resolve( ) };
    frame_element.onload  = function ( ) { frame_deferred.resolve( ) };
    frame_element.src = frame || 'data:,';
    
    var chat_deferred = $.Deferred( );
    var chat_element = document.createElement( 'canvas' );
    chat_element.setAttribute( 'id', 'tool_profilebuilder_canvas_default_element_chat' );
    Tool_Profilebuilder_canvaschat( chat_deferred, chat_element, chat, 900, 100 );
    
    var chatbadge_deferred = $.Deferred( );
    var chatbadge_element = document.createElement( 'img' );
    if ( typeof chatbadge === 'undefined' ) chatbadge_element.style.display = 'none';
    chatbadge_element.setAttribute( 'id', 'tool_profilebuilder_canvas_default_element_chatbadge' );
    chatbadge_element.onerror = function ( ) { chatbadge_deferred.resolve( ) };
    chatbadge_element.onload  = function ( ) { chatbadge_deferred.resolve( ) };
    chatbadge_element.src = chatbadge || 'data:,';
    
    var badge_deferred = $.Deferred( );
    var badge_element = document.createElement( 'img' );
    if ( typeof badge === 'undefined' ) badge_element.style.display = 'none';
    badge_element.setAttribute( 'id', 'tool_profilebuilder_canvas_default_element_badge' );
    badge_element.onerror = function ( ) { badge_deferred.resolve( ) };
    badge_element.onload  = function ( ) { badge_deferred.resolve( ) };
    badge_element.src = badge || 'data:,';
    
    var compo_element = document.createElement( 'div' );
    compo_element.setAttribute( 'id', 'tool_profilebuilder_canvas_default_element_compo' );
    compo_element.append( platoid_element );

    var starbadge_deferred = $.Deferred( );
    if ( starbadge_n > 0 && starbadge )
    {
        var starbadge_element = document.createElement( 'img' );
        starbadge_element.setAttribute( 'id', 'tool_profilebuilder_canvas_default_element_starbadge' );
        starbadge_element.onerror = function ( ) { starbadge_deferred.resolve( ) };
        starbadge_element.onload  = function ( ) { starbadge_deferred.resolve( ) };
        starbadge_element.src = starbadge;
        for ( var n = 0; n < starbadge_n; n++ ) { compo_element.append( starbadge_element.cloneNode( true ) ) }
    }
    else starbadge_deferred.resolve( );
    compo_element.append( badge_element );
    compo_element.append( chatbadge_element );
    
    $.when( picture_deferred, banner_deferred, frame_deferred, chat_deferred, chatbadge_deferred, badge_deferred, starbadge_deferred ).then
    (
        function ( )
        {
            if ( render !== Tool_Profilebuilder_render ) return;
            canvas.replaceChildren( banner_element, frame_element, picture_element, compo_element, chat_element, bio_element );

            var chat_update = 0;
            Tool_Profilebuilder_refresh_theme = function ( )
            {
                if ( theme === util_theme ) return;
                theme = util_theme;
                if ( banner === 'theme.banner.default' ) banner_element.src = theme_val( banner );
                if ( ! themed_chat ) return;

                var update = ++chat_update;
                var source = theme_val( chat, theme );
                if ( chat_element.dataset.chatSource === source ) return;

                // Swap the bubble and its text color together once the new bubble is ready.
                var next_chat = document.createElement( 'canvas' );
                next_chat.id = chat_element.id;
                var ready = $.Deferred( );
                ready.done( function ( )
                {
                    if ( update !== chat_update || render !== Tool_Profilebuilder_render || ! next_chat.width ) return;

                    chat_element.replaceWith( next_chat );
                    chat_element = next_chat;
                    bio_element.style.color = theme_val( chat_color, theme );
                } );
                Tool_Profilebuilder_canvaschat( ready, next_chat, source, 900, 100 );
            };
            Tool_Profilebuilder_refresh_theme( );
            
            if ( typeof deferred !== 'undefined' ) deferred.resolve( );
        }
    );
}

function Tool_Profilebuilder_canvaschat ( deferred, canvas, chat, repeat_x, repeat_y )
{
    chat = theme_val( chat ) || 'data:,';

    if ( canvas instanceof jQuery ) canvas = canvas.get( 0 );

    canvas.dataset.chatSource = chat;
    var image = document.createElement( 'img' );
    image.onerror = function ( )
    {
        if ( canvas.dataset.chatSource === chat ) canvas.width = canvas.height = 0;
        if ( deferred ) deferred.resolve( );
    };
    image.onload = function ( )
    {
        if ( canvas.dataset.chatSource !== chat ) return;

        var width = image.naturalWidth - 2;
        var height = image.naturalHeight - 2;
        var left = Math.floor( width / 2 );
        var right = width - left + 1;
        var top = Math.floor( height / 2 );
        var bottom = height - top;

        // Trim the one-pixel border and stretch the center column and row.
        var horizontal = document.createElement( 'canvas' );
        horizontal.width = width + repeat_x;
        horizontal.height = height;
        var context = horizontal.getContext( '2d' );
        context.imageSmoothingEnabled = false;
        context.drawImage( image, 1, 1, left, height, 0, 0, left, height );
        context.drawImage( image, right, 1, 1, height, left, 0, repeat_x, height );
        context.drawImage( image, right, 1, left, height, left + repeat_x, 0, left, height );

        canvas.width = horizontal.width;
        canvas.height = height + repeat_y;
        context = canvas.getContext( '2d' );
        context.imageSmoothingEnabled = false;
        context.drawImage( horizontal, 0, 0, canvas.width, top, 0, 0, canvas.width, top );
        context.drawImage( horizontal, 0, bottom, canvas.width, 1, 0, top, canvas.width, repeat_y );
        context.drawImage( horizontal, 0, bottom, canvas.width, top, 0, top + repeat_y, canvas.width, top );

        if ( deferred ) deferred.resolve( );
    };
    image.src = chat;
}

/* ////////////////////////////////////////////////// */

})()


