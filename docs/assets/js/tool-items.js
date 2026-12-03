(function(){

/* ////////////////////////////////////////////////// */

$( document ).ready
(
    function ( )
    {
        var status = $( '#items-loading' );
        $( '#popup-info' ).insertAfter( status );
        var url = $( '#tool_items_table_default' ).attr( 'data-catalog' );

        var spinner = status.html( );
        async function load_catalog ( )
        {
            var catalog;
            try
            {
                var response = await fetch( url );
                if ( ! response.ok ) throw new Error( 'Items catalog unavailable' );
                catalog = await response.json( );
                if ( ! catalog || ! Array.isArray( catalog.rows ) || ! catalog.media || typeof catalog.media !== 'object' || Array.isArray( catalog.media ) )
                    throw new Error( 'Items catalog malformed' );
            }
            catch ( error )
            {
                var retry = $( '<button type="button" class="btn btn-link p-0">Retry</button>' );
                retry.one( 'click', function ( )
                {
                    status.html( spinner );
                    load_catalog( );
                } );
                status.text( 'Could not load items. ' ).append( retry );
                return;
            }

            items = catalog.media;
            Tool_Items( catalog.rows, status );
        }
        load_catalog( );
    }
);

/* ////////////////////////////////////////////////// */

const Tool_Items_conf =
{
    'namespace'  : 'tool_items',
    'host_image' : 'https://profile.platocdn.com',
    'host_audio' : 'https://game-assets-prod.platocdn.com',
};

const Tool_Items_var =
{
    'list_ver' : 1,
    'list_max' : 1000,
};

/////

var col = new Object( null );
$.each( [ 'id', 'type', 'name', 'price', 'info', 'new', 'disc', 'rare', 'tour', 'rank', 'event' ], function ( idx, val ) { col[val] = idx } );

var uri_image = function ( row, idx = 0 ) { return items[row.data( )[col.id]].med.images[idx].uri };

var items;
var preload = null;

var query = _util_query( );

var cache_driver = Util_Cache_Driver_Local;
if      ( query.cd === 'temp'   ) cache_driver = Util_Cache_Driver_Temp;
else if ( query.cd === 'local'  ) cache_driver = Util_Cache_Driver_Local;
else if ( query.cd === 'remote' ) cache_driver = Util_Cache_Driver_Remote;
delete query.cd;

var cache_key = 'tool_items';
if ( query.ck ) cache_key = 'tool_items_' + query.ck;
delete query.ck;

var cache_clear = false;
//if ( query.cc ) cache_clear = true;
//delete query.cc;

var cache = Util_Cache
(
    {
        'driver' : cache_driver,
        'key'    : cache_key,
        'clear'  : cache_clear,
        
        'callbackrw' : function ( ref )
        {
            if ( ref.list_ver !== Tool_Items_var.list_ver || ! _util_is_hash( ref.list ) )
            {
                ref.list_ver = Tool_Items_var.list_ver;
                ref.list     = new Object( null );
            }
        },
    }
);

var filter =
{
    id       : null,
    list     : 0,
  //query    : null,
    cat      : null,
    type     : null,
    currency : null,
    pricemin : null,
    pricemax : null,
};

/* ////////////////////////////////////////////////// */

function Tool_Items ( rows, status )
{
    
    // table
    
    var table_default = $( '#tool_items_table_default' );
    
    var focus_results = false;
    table_default.on( 'page.dt', function ( )
    {
        focus_results = $( document.activeElement ).is( '#tool_items_table_default_paginate .page-link:focus-visible' );
    } ).on( 'draw.dt', function ( )
    {
        $( '#tool_items_table_default_paginate .page-link' ).each( function ( )
        {
            var disabled = this.parentElement.classList.contains( 'disabled' );
            $( this ).attr( { tabindex : disabled ? -1 : 0, 'aria-disabled' : disabled ? 'true' : null } );
        } );

        if ( ! focus_results ) return;
        focus_results = false;
        var target = this.querySelector( '.tool-items-name' ) || this.querySelector( 'thead th' );
        target.focus( { preventScroll : true } );
    } );
    
    // modal
    
    var modal_default = $( '#popup-item' );
    modal_default.find( '.modal-button-left' ).attr( { 'aria-label' : 'Favorite', 'aria-pressed' : 'false' } );
    modal_default.find( '.modal-button-right' ).attr( 'aria-label', 'Close' );
    
    // datatable
    
    var columns = [
        { targets : col.price, data : {
            _ : col.price + '.display', sort : col.price + '.@data-order',
            type : col.price + '.@data-order', filter : col.price + '.@data-filter',
        } },
        { targets : col.name, createdCell : function ( cell ) {
            $( cell ).wrapInner( '<button type="button" aria-haspopup="dialog" class="tool-items-name d-block w-100 border-0 p-0 bg-transparent text-reset"></button>' );
        } },
        { targets : [ col.type, col.name, col.price, col.info ], visible : true, searchable : true },
        { targets : '_all', visible : false, searchable : false },
    ];

    Util_Datatable
    (
        {
            'element'     : table_default,
            'dom'         : "<'row'<'#tool_items_dom_filter.col-sm-12'>><'tool-items-results'<'row'<'col-sm-12'tr>><'row'<'col-sm-12 col-md-5'i><'col-sm-12 col-md-7'p>>>",
            'def'         : columns,
            'options'     : {
                data : rows,
                deferRender : true,
                rowId : function ( row ) { return 'id-' + row[col.id] },
            },
            'wordentries' : 'items',
            
            'init' : function ( datatable )
            {
                Tool_Items_filter( datatable );
                Tool_Items_query ( datatable );
                
                status.remove( );
                $( '.loaded-b' ).removeClass( 'd-none' );
            },
            
            'callbackrowclick' : function ( datatable, row )
            {
                var button = row.node( ).querySelector( '.tool-items-name' );
                if ( button && button === document.activeElement )
                    modal_default.one( 'hidden.bs.modal', function ( )
                    {
                        var target = button.isConnected ? button : table_default.find( '.tool-items-name' ).get( 0 ) ||
                            document.getElementById( 'tool_items_form_filter_field_query' );
                        target.focus( { preventScroll : true } );
                    } );

                Tool_Items_popup( datatable, row );
            },
            
            'callbackinfo' : function ( undefined, undefined, undefined, undefined, items )
            {
                return items.toLocaleString( 'en-US' ) + ' items';
            },
        }
    );
    
    //
    
    modal_default.on
    (
        'hidden.bs.modal',
        function ( event )
        {
            modal_default.find( 'audio' ).each
            (
                function ( )
                {
                    this.pause( );
                    this.currentTime = 0;
                    this.setAttribute( 'src', '' );
                    this.load( );
                }
            );
        }
    );
    
}

function Tool_Items_filter ( datatable )
{
    // dom filter
    
    $( '#tool_items_dom_filter' ).html
    (
        '\
            <form id="tool_items_form_filter" autocomplete="off">\
                <div class="form-group">\
                    <select id="tool_items_form_filter_field_cat" class="custom-select custom-select-sm form-control form-control-sm" autocomplete="off">\
                        <option value="Any" data-filter-col="" data-filter-val="" selected>Any Category</option>\
                    </select>\
                </div>\
                <div class="form-group">\
                    <select id="tool_items_form_filter_field_type" class="custom-select custom-select-sm form-control form-control-sm" autocomplete="off">\
                        <option value="Any" data-filter-col="" data-filter-val="" selected>Any Type</option>\
                    </select>\
                </div>\
                <div class="form-group">\
                    <select id="tool_items_form_filter_field_currency" class="custom-select custom-select-sm form-control form-control-sm" aria-label="Currency" autocomplete="off">\
                        <option value="" selected>Any Currency</option>\
                        <option value="p">Pips</option>\
                        <option value="c">Coins</option>\
                    </select>\
                </div>\
                <div class="form-group">\
                    <input id="tool_items_form_filter_field_query" class="form-control form-control-sm" type="search" autocomplete="off">\
                </div>\
                <div class="form-group">\
                    <button type="button" id="tool_items_form_filter_collap_other_button_open" class="collapsed" data-toggle="collapse" data-target="#tool_items_form_filter_collap_other" aria-expanded="false" aria-controls="tool_items_form_filter_collap_other">\
                        <i class="fa" data-icon-o="&#xf068;" data-icon-c="&#xf067;"></i> Additional Filters\
                    </button>\
                </div>\
                <div id="tool_items_form_filter_collap_other" class="collapse">\
                    <div class="form-group row">\
                        <label class="col-auto col-form-label" for="tool_items_form_filter_field_pricemin">Price Min:</label>\
                        <div class="col pl-0">\
                            <input id="tool_items_form_filter_field_pricemin" class="form-control form-control-sm" type="search" inputmode="numeric" maxlength="10" autocomplete="off"></input>\
                        </div>\
                    </div>\
                    <div class="form-group row">\
                        <label class="col-auto col-form-label" for="tool_items_form_filter_field_pricemax">Price Max:</label>\
                        <div class="col pl-0">\
                            <input id="tool_items_form_filter_field_pricemax" class="form-control form-control-sm" type="search" inputmode="numeric" maxlength="10" autocomplete="off"></input>\
                        </div>\
                    </div>\
                </div>\
            </form>\
        '
    );
    
    Tool_Items_filter_slide( );

    // field query
    
    var field_query = $( '#tool_items_form_filter_field_query' );
    
    field_query.on
    (
        'val',
        function ( event, val = '', draw = false )
        {
            $( this ).val( val );
            $( this ).trigger( 'input', [ draw ] );
        }
    );
    
    field_query.on
    (
        'input',
        function ( event, draw = true )
        {
            var val = $( this ).val( );
            datatable.search( val );
            if ( draw ) datatable.draw( );
        }
    );
    
    // field cat
    
    var field_cat = $( '#tool_items_form_filter_field_cat' );
    
    $(
        [
            [ 'Favorite',   'list',    '',  '&#9734; Favorite' ],
            [ 'New',        col.new,   '1', 'New'              ],
            [ 'Discounted', col.disc,  '1', 'Discounted'       ],
            [ 'Rare',       col.rare,  '1', 'Rare'             ],
            [ 'Tournament', col.tour,  '1', 'Tournament Prize' ],
            [ 'Ranked',     col.rank,  '1', 'Ranked Prize'     ],
            [ 'Event',      col.event, '1', 'Event Prize'      ],
        ]
    )
    .each( function ( idx, val ) { field_cat.append( '<option value="' + val[0] + '" data-filter-col="' + val[1] + '" data-filter-val="' + val[2] + '">' + val[3] + '</option>' ) } );
    
    field_cat.on
    (
        'val',
        function ( event, val = '', draw = false )
        {
            var regexp = new RegExp( $.fn.dataTable.util.escapeRegex( val ).split( ' ' ).join( '.+' ), 'i' );
            var filter = function ( ) { return regexp.test( $( this ).val( ) ) };
            $( this ).find( 'option' ).filter( filter ).first( ).attr( 'selected', true );
            $( this ).trigger( 'change', [ draw ] );
        }
    );
    
    field_cat.on
    (
        'change',
        function ( event, draw = true )
        {
            var opt = $( this ).find( 'option' ).filter( ':selected' );
            var col = opt.data( 'filter-col' );
            var val = opt.data( 'filter-val' );
            
            if      ( ! col )         { filter.cat = null;         filter.list = 0                }
            else if ( col == 'list' ) { filter.cat = null;         filter.list = 1; cache.read( ) }
            else                      { filter.cat = [ col, val ]; filter.list = 0                }
            
            if ( draw ) datatable.draw( );
        }
    );
    
    // field type
    
    var field_type = $( '#tool_items_form_filter_field_type' );
    
    datatable.column( col.type ).data( ).unique( )
    .sort( function ( a, b ) { return a.toLowerCase( ).localeCompare( b.toLowerCase( ) ) } )
    .each( function ( val  ) { field_type.append( '<option value="' + val + '" data-filter-col="' + col.type + '" data-filter-val="' + val + '">' + val + '</option>' ) } );
    
    field_type.on
    (
        'val',
        function ( event, val = '', draw = false )
        {
            var regexp = new RegExp( $.fn.dataTable.util.escapeRegex( val ).split( ' ' ).join( '.+' ), 'i' );
            var filter = function ( ) { return regexp.test( $( this ).val( ) ) };
            $( this ).find( 'option' ).filter( filter ).first( ).attr( 'selected', true );
            $( this ).trigger( 'change', [ draw ] );
        }
    );
    
    field_type.on
    (
        'change',
        function ( event, draw = true )
        {
            var opt = $( this ).find( 'option' ).filter( ':selected' );
            var col = opt.data( 'filter-col' );
            var val = opt.data( 'filter-val' );
            filter.type = ( ! col ) ? null : [ col, val ];
            if ( draw ) datatable.draw( );
        }
    );
    
    $( '#tool_items_form_filter_field_currency' ).on( 'change', function ( )
    {
        filter.currency = this.value;
        datatable.draw( );
    } );

    // field pricemin
    
    var field_pricemin = $( '#tool_items_form_filter_field_pricemin' );
    
    field_pricemin.on
    (
        'val',
        function ( event, val = '', draw = false )
        {
            $( this ).val( val );
            $( this ).trigger( 'input', [ draw ] );
        }
    );
    
    field_pricemin.on
    (
        'input',
        function ( event, draw = true )
        {
            var val = $( this ).val( );
            if ( ! /^\d{0,10}$/.test( val ) ) $( this ).val( val = val.replace( /\D+/g, '' ).substring( 0, 10 ) );
            val = parseInt( val, 10 );
            filter.pricemin = ( isNaN( val ) ) ? null : [ val ];
            if ( draw ) datatable.draw( );
        }
    );
    
    // field pricemax
    
    var field_pricemax = $( '#tool_items_form_filter_field_pricemax' );
    
    field_pricemax.on
    (
        'val',
        function ( event, val = '', draw = false )
        {
            $( this ).val( val );
            $( this ).trigger( 'input', [ draw ] );
        }
    );
    
    field_pricemax.on
    (
        'input',
        function ( event, draw = true )
        {
            var val = $( this ).val( );
            if ( ! /^\d{0,10}$/.test( val ) ) $( this ).val( val = val.replace( /\D+/g, '' ).substring( 0, 10 ) );
            val = parseInt( val, 10 );
            filter.pricemax = ( isNaN( val ) ) ? null : [ val ];
            if ( draw ) datatable.draw( );
        }
    );
    
    //
    
    $.fn.dataTable.ext.search.push
    (
        function ( undefined, undefined, undefined, row_data )
        {
            if ( filter.id   && ! filter.id.includes( row_data[col.id] )                ) return false;
            if ( filter.list && typeof cache.ref.list[row_data[col.id]] === 'undefined' ) return false;
            if ( filter.cat  && row_data[filter.cat [0]] != filter.cat [1]              ) return false;
            if ( filter.type && row_data[filter.type[0]] != filter.type[1]              ) return false;
            var cost = row_data[col.price];
            if ( filter.currency && ! cost.display.includes( '<i class="' + filter.currency + '"></i>' ) ) return false;
            if ( filter.pricemin || filter.pricemax )
            {
                var order = cost['@data-order'];
                if ( filter.currency )
                {
                    // Dual prices store coins and pips as "coins.pips" for sorting.
                    var amounts = String( order ).split( '.' );
                    order = filter.currency === 'p' && amounts.length > 1 ? amounts[1] : amounts[0];
                }
                var price = parseFloat( order ) || 0;
                if ( filter.pricemin && filter.pricemin[0] > price ) return false;
                if ( filter.pricemax && filter.pricemax[0] < price ) return false;
            }
            
            return true;
        }
    );
    
    //
    
    return true;
}

function Tool_Items_filter_slide ( )
{
    if ( ! Element.prototype.animate ) return;

    var toggle = document.getElementById( 'tool_items_form_filter_collap_other_button_open' );
    var panel = document.getElementById( 'tool_items_form_filter_collap_other' );
    var results = document.querySelector( '#tool_items_table_default_wrapper .tool-items-results' );
    var footer = document.querySelector( 'body > footer' );
    var reduced_motion = window.matchMedia( '(prefers-reduced-motion: reduce)' );

    toggle.addEventListener( 'click', function ( event )
    {
        if ( panel.classList.contains( 'tool-items-filter-sliding' ) )
        {
            event.stopPropagation( );
            return;
        }
        if ( reduced_motion.matches || panel.classList.contains( 'collapsing' ) ) return;
        event.stopPropagation( );

        var opening = ! panel.classList.contains( 'show' );
        if ( ! opening && panel.contains( document.activeElement ) ) toggle.focus( { preventScroll : true } );
        toggle.classList.toggle( 'collapsed', ! opening );
        toggle.setAttribute( 'aria-expanded', String( opening ) );
        panel.inert = ! opening;

        // Measure both layouts, then move the visible content with transforms.
        panel.classList.remove( 'show' );
        var closed_top = results.offsetTop;
        panel.classList.add( 'show', 'tool-items-filter-sliding' );
        var raised = 'translateY(' + ( closed_top - results.offsetTop ) + 'px)';
        var transform = opening ? [ raised, 'translateY(0)' ] : [ 'translateY(0)', raised ];
        var nodes = [ ...panel.children, results ];
        if ( footer ) nodes.push( footer );
        var animations = nodes.map( node => node.animate( { transform }, { duration : 240, easing : 'ease-out', fill : 'both' } ) );

        function finish ( )
        {
            window.removeEventListener( 'resize', finish );
            panel.classList.toggle( 'show', opening );
            panel.classList.remove( 'tool-items-filter-sliding' );
            panel.inert = false;
            animations.forEach( animation => animation.cancel( ) );
        }

        window.addEventListener( 'resize', finish, { once : true } );
        animations[0].onfinish = finish;
    } );
}

function Tool_Items_query ( datatable )
{
    if ( jQuery.isEmptyObject( query ) ) return;
    
    if ( query.id && /^\S+$/.test( query.id ) )
    {
        var id = query.id;
        var row = Object.prototype.hasOwnProperty.call( items, id ) && datatable.row( '#id-' + id );
        if ( ! row || ! row.any( ) ) _util_popup_notice( 'Invalid item id' );
        else
        {
            var source = new URL( window.location.href );
            var remaining = source.search.slice( 1 ).split( '&' )
                .filter( pair => _util_query( '?' + pair ).id === undefined ).join( '&' );

            function clear_item_link ( )
            {
                var url = new URL( window.location.href );
                if ( url.pathname !== source.pathname || url.search !== source.search ) return;
                url.search = remaining ? '?' + remaining : '';
                window.history.replaceState( window.history.state, '', url );
            }

            $( '#popup-item' ).one( 'hidden.bs.modal', function ( )
            {
                if ( window.history.state === this.id )
                    window.addEventListener( 'popstate', clear_item_link, { once : true } );
                clear_item_link( );
            } );
            Tool_Items_popup( datatable, row );
        }
        return;
    }
    
    var draw          = false;
    var collap_other  = false;
  //var collap_hidden = false;
    
    if ( query.id && ! /^\S+$/.test( query.id ) )
    {
        var id = query.id.split( ' ' );
        if ( id.some( function ( id ) { return typeof items[id] === 'undefined' } ) ) _util_popup_notice( 'Invalid item id' );
        else filter.id = id;
        draw = true;
    }
    
    if ( query.q )
    {
        $( '#tool_items_form_filter_field_query' ).trigger( 'val', query.q );
        draw = true;
    }
    
    if ( query.c )
    {
        $( '#tool_items_form_filter_field_cat' ).trigger( 'val', query.c );
        draw = true;
    }
    
    if ( query.t )
    {
        $( '#tool_items_form_filter_field_type' ).trigger( 'val', query.t );
        draw = true;
    }
    
    if ( query.p || query.pmin )
    {
        $( '#tool_items_form_filter_field_pricemin' ).trigger( 'val', query.p || query.pmin );
        draw = true;
        collap_other = true;
    }
    
    if ( query.p || query.pmax )
    {
        $( '#tool_items_form_filter_field_pricemax' ).trigger( 'val', query.p || query.pmax );
        draw = true;
        collap_other = true;
    }
    
    if ( draw ) datatable.draw( );
    
    if ( collap_other )
    {
        $( '#tool_items_form_filter_collap_other_button_open' ).removeClass( 'collapsed' ).attr( 'aria-expanded', 'true' );
        $( '#tool_items_form_filter_collap_other' ).addClass( 'show' );
    }
    
    /*
    if ( query.id && /^\d+$/.test( query.id ) )
    {
        var id = query.id;
        if ( typeof items[id] === 'undefined' ) _util_popup_notice( 'Invalid item id' );
        else Tool_Items_popup( datatable, datatable.row( '#id-' + id ) );
    }
    */
    
    return true;
}

function Tool_Items_popup ( datatable, row )
{
  //var element = $( row.node( ) );
    
    var row_data = row.data( );
    
    var id     = row_data[col.id   ];
    var type   = row_data[col.type ];
    var name   = row_data[col.name ];
    var price  = row_data[col.price].display;
    var info   = row_data[col.info ];
    var images = items[id].med.images;
    var audios = items[id].med.audios;
    var url    = 'https://platopedia.com/items?id=' + id; // window.location.protocol + window.location.host + window.location.pathname + '?id=' + id; // window.location.href.split( '?' )[0] + '?id=' + id;
    
    var cats = [ 'New', 'Discounted', 'Rare', 'Tournament Prize', 'Ranked Prize', 'Event Prize' ];
    cats = $.grep( cats, function ( cat, idx ) { return row_data[idx + col.new] === '1' } );
    if ( cats.length === 0 ) cats.push( 'None' );
  //cats = $.map( cats, function ( cat, idx ) { return '<span class="badge badge-pill badge-cat">' + cat + '</span>' } );
    cats = cats.join( ', ' );
    
    var modal              = $( '#popup-item' );
    var modal_button_left  = modal.find( '.modal-button-left'  );
  //var modal_button_right = modal.find( '.modal-button-right' );
    var modal_title        = modal.find( '.modal-title'        );
    var modal_body         = modal.find( '.modal-body'         );
    
  //var deferred = $.Deferred( );
  //$.when( deferred ).then( function ( ) { modal_body.find( '.row' ).removeClass( 'd-none' ) } );
    
    modal_title.html( name );
    
    modal_body.html
    (
        '\
            <table class="table table-borderless w-auto">\
                <tbody>\
                    <tr>\
                        <td class="text-left align-top font-weight-bold">Cat:</td>\
                        <td class="text-left">' + cats + '</td>\
                    </tr>\
                    <tr>\
                        <td class="text-left align-top font-weight-bold">Type:</td>\
                        <td class="text-left">' + type + '</td>\
                    </tr>\
                    <tr>\
                        <td class="text-left align-top font-weight-bold">Price:</td>\
                        <td class="text-left">' + price + '</td>\
                    </tr>\
                    <tr>\
                        <td class="text-left align-top font-weight-bold">Info:</td>\
                        <td class="text-left">' + info + '</td>\
                    </tr>\
                    <tr>\
                        <td class="text-left align-top font-weight-bold">Link:</td>\
                        <td class="text-left"><a class="btn-copy" href="'+ url + '">Click to copy</a></td>\
                    </tr>\
                </tbody>\
            </table>\
        '
    );
    
    if ( typeof images !== 'undefined' && images.length > 0 )
    {
        $.each
        (
            images,
            function ( idx, val )
            {
                var type = val.type;
                var uri  = val.uri;
                var url  = Tool_Items_conf.host_image + '/' + uri;
                
                var image     = new Image( );
              //image.onload  = function ( ) { deferred.resolve( ) }
              //image.onerror = function ( ) { deferred.resolve( ) }
                image.src     = url;
                
                modal_body.append
                (
                    '\
                        <div class="row">\
                            <div class="col text-center">\
                                <!--<figure class="figure">-->\
                                    <!--<figcaption class="figure-caption">' + type + ':</figcaption>-->\
                                    <img class="d-block w-100" src="' + url + '" />\
                                <!--</figure>-->\
                            </div>\
                        </div>\
                    '
                );
            }
        );
    }
    
    if ( typeof audios !== 'undefined' && audios.length > 0 )
    {
        $.each
        (
            audios,
            function ( idx, val )
            {
                var type = val.type;
                var uri  = val.uri;
                var url  = Tool_Items_conf.host_audio + '/' + uri;
                
                modal_body.append
                (
                    '\
                        <div class="row">\
                            <div class="col text-center">\
                                <figure class="figure">\
                                    <figcaption class="figure-caption">' + type + ':</figcaption>\
                                    <audio controls controlsList="nodownload"><source type="audio/mp4" src="' + url + '"><a href="' + url + '" target="_blank">' + type + '</a></audio>\
                                </figure>\
                            </div>\
                        </div>\
                    '
                );
            }
        );
    }
    
    document.dispatchEvent( new CustomEvent( 'tool_items_popup_body', { 'detail' : { } } ) );
    
    modal.modal( 'show' );
    
    modal            .off( 'swiped.popup' );
    modal            .off( 'keyup.popup'  );
    modal_button_left.off( 'toggle.popup' );
    modal_button_left.off( 'click.popup'  );
    
    modal_button_left.on
    (
        'toggle.popup',
        function ( event )
        {
            var favorite = typeof cache.ref.list[id] !== 'undefined';
            $( this ).removeClass( 'is-off is-on' ).addClass( favorite ? 'is-on' : 'is-off' )
                .attr( 'aria-pressed', String( favorite ) );
            if ( filter.list ) datatable.draw( 'full-hold' );
        }
    );
    
    if ( cache.read( ) ) modal_button_left.trigger( 'toggle.popup' );
    
    modal_button_left.on
    (
        'click.popup',
        function ( event )
        {
            if ( typeof cache.ref.list[id] === 'undefined' )
            {
                if ( Object.keys( cache.ref.list ).length >= Tool_Items_var.list_max ) return _util_popup_notice( 'Maximum of ' + Tool_Items_var.list_max + ' Favorites exceeded' );
                
                cache.ref.list[id] = 1;
                if ( cache.write( ) ) modal_button_left.trigger( 'toggle.popup' );
                else delete cache.ref.list[id];
            }
            else
            {
                delete cache.ref.list[id];
                if ( cache.write( ) ) modal_button_left.trigger( 'toggle.popup' );
                else cache.ref.list[id] = 1;
            }
        }
    );
    
    var row_prev = row.prev( );
    var row_next = row.next( );

    modal.on
    (
        'keyup.popup',
        function ( event )
        {
            var op = event.key;
            if ( op === '\\' ) modal_button_left.trigger( 'click.popup' );
            if ( op !== 'ArrowLeft' && op !== 'ArrowRight' ) return;

            var target = op === 'ArrowLeft' ? row_prev : row_next;
            if ( row.equal( target ) ) return;
            Tool_Items_popup( datatable, target );
            modal.focus( );
        }
    );

    modal.on
    (
        'swiped.popup',
        function ( event )
        {
            if ( ! row.equal( row_prev, row_next ) )
            {
                var op = event.detail.dir;
                if      ( op === 'right' ) Tool_Items_popup( datatable, row_prev );
                else if ( op === 'left'  ) Tool_Items_popup( datatable, row_next );
            }
            
            modal.focus( ); // quickfix
        }
    );
    
    preload = [ new Image( ), new Image( ) ];
    preload[0].src = Tool_Items_conf.host_image + '/' + uri_image( row_prev );
    preload[1].src = Tool_Items_conf.host_image + '/' + uri_image( row_next );
    
    row.page( true );
    
    return true;
}

/* ////////////////////////////////////////////////// */

})()


